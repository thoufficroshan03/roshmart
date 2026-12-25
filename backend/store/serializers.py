from decimal import Decimal
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework import serializers
from .models import (
    Product, ProductReview, Restaurant, MenuItem, Order, OrderItem,
    UserProfile, SavedAddress,
)

FREE_DELIVERY_THRESHOLD = Decimal('499.00')
FLAT_DELIVERY_CHARGE = Decimal('40.00')
GST_RATE = Decimal('0.05')


class RegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'first_name', 'last_name']
        extra_kwargs = {'password': {'write_only': True}}

    def validate(self, data):
        try:
            validate_password(
                data['password'],
                User(username=data.get('username'), email=data.get('email', '')),
            )
        except DjangoValidationError as e:
            raise serializers.ValidationError({'password': e.messages})
        return data

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        UserProfile.objects.get_or_create(user=user)
        return user


class ProfileSerializer(serializers.Serializer):
    username = serializers.CharField(read_only=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    theme = serializers.ChoiceField(choices=['light', 'dark'], required=False)
    language = serializers.ChoiceField(choices=['en', 'ta'], required=False)
    notify_orders = serializers.BooleanField(required=False)
    notify_offers = serializers.BooleanField(required=False)
    notify_sms = serializers.BooleanField(required=False)
    date_joined = serializers.DateTimeField(read_only=True)


class SavedAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedAddress
        fields = [
            'id', 'label', 'full_name', 'phone', 'address_line',
            'city', 'pincode', 'is_default', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class ProductReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    rating = serializers.IntegerField(min_value=1, max_value=5)

    class Meta:
        model = ProductReview
        fields = ['id', 'username', 'rating', 'title', 'comment', 'created_at']
        read_only_fields = ['id', 'username', 'created_at']


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = '__all__'


class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = '__all__'


class RestaurantSerializer(serializers.ModelSerializer):
    menu_items = MenuItemSerializer(many=True, read_only=True)

    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'location', 'cuisine', 'rating', 'reviews_count',
            'delivery_time_mins', 'delivery_time_label', 'distance_km',
            'cost_for_two', 'offer_text', 'is_pure_veg', 'is_promoted',
            'image', 'image_url', 'menu_items',
        ]


class CartLineSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=['product', 'menu'])
    id = serializers.IntegerField(min_value=1)
    qty = serializers.IntegerField(min_value=1, max_value=50)


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['item_type', 'item_id', 'name', 'price', 'qty']


class OrderFeedbackSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=1000, required=False, allow_blank=True, default='')


class OrderSerializer(serializers.ModelSerializer):
    cart = CartLineSerializer(many=True, write_only=True, allow_empty=False)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'address', 'subtotal', 'delivery_charge', 'gst_amount',
            'total_price', 'payment_method', 'status', 'feedback_rating',
            'feedback_comment', 'cancelled_at', 'created_at', 'items', 'cart',
        ]
        read_only_fields = [
            'subtotal', 'delivery_charge', 'gst_amount', 'total_price',
            'payment_method', 'status', 'feedback_rating', 'feedback_comment',
            'cancelled_at', 'created_at',
        ]

    @transaction.atomic
    def create(self, validated_data):
        # Prices, delivery charges, GST, and totals come only from the database, never from the browser.
        wanted = {}
        for line in validated_data.pop('cart'):
            key = (line['type'], line['id'])
            wanted[key] = wanted.get(key, 0) + line['qty']

        lines, subtotal = [], Decimal('0.00')
        for (kind, pk), qty in sorted(wanted.items()):
            if qty > 50:
                raise serializers.ValidationError({'cart': 'You can order at most 50 of the same item at once.'})
            model = Product if kind == 'product' else MenuItem
            item = model.objects.select_for_update().filter(pk=pk).first()
            if item is None:
                raise serializers.ValidationError({'cart': 'An item is no longer available. Remove it and try again.'})
            if kind == 'product':
                if item.stock < qty:
                    raise serializers.ValidationError({'cart': f'Only {item.stock} left of {item.name}.'})
                item.stock -= qty
                item.save(update_fields=['stock'])
            lines.append(OrderItem(item_type=kind, item_id=pk, name=item.name, price=item.price, qty=qty))
            subtotal += item.price * qty

        delivery_charge = Decimal('0.00') if subtotal >= FREE_DELIVERY_THRESHOLD else FLAT_DELIVERY_CHARGE
        gst_amount = (subtotal * GST_RATE).quantize(Decimal('0.01'))
        total_price = subtotal + delivery_charge + gst_amount

        order = Order.objects.create(
            subtotal=subtotal,
            delivery_charge=delivery_charge,
            gst_amount=gst_amount,
            total_price=total_price,
            payment_method='Cash on Delivery Only',
            **validated_data,
        )
        for line in lines:
            line.order = order
        OrderItem.objects.bulk_create(lines)
        return order
