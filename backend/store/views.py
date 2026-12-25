from decimal import Decimal
from django.db import transaction
from django.db.models import Avg
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import (
    Product, ProductReview, Restaurant, Order, UserProfile, SavedAddress,
)
from .serializers import (
    RegisterSerializer, ProductSerializer, ProductReviewSerializer,
    RestaurantSerializer, OrderSerializer, OrderFeedbackSerializer,
    ProfileSerializer, SavedAddressSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    throttle_scope = 'auth'
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    throttle_scope = 'auth'


class ProductListView(generics.ListAPIView):
    queryset = Product.objects.order_by('-id')
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]


class ProductReviewListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        reviews = product.reviews.select_related('user').all()
        return Response(ProductReviewSerializer(reviews, many=True).data)

    @transaction.atomic
    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        serializer = ProductReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(product=product, user=request.user)
        # Update aggregate rating smoothly incorporating the new review
        avg = product.reviews.aggregate(avg=Avg('rating'))['avg']
        if avg is not None:
            product.reviews_count = (product.reviews_count or 0) + 1
            product.rating = Decimal(str(round(avg, 1)))
            product.save(update_fields=['rating', 'reviews_count'])
        return Response(ProductReviewSerializer(review).data, status=status.HTTP_201_CREATED)


class RestaurantListView(generics.ListAPIView):
    queryset = Restaurant.objects.prefetch_related('menu_items').order_by('id')
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.AllowAny]


class OrderListCreateView(generics.ListCreateAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Order.objects.filter(user=self.request.user)
            .prefetch_related('items')
            .order_by('-created_at', '-id')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class OrderCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related('items'), pk=pk, user=request.user)
        if order.status == 'Cancelled':
            return Response({'detail': 'Order is already cancelled.'}, status=status.HTTP_400_BAD_REQUEST)
        if order.status.lower().startswith('delivered'):
            return Response({'detail': 'Delivered orders cannot be cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

        # Restore stock atomically for every product line item in this order
        restored = []
        for line in order.items.all():
            if line.item_type != 'product':
                continue
            product = None
            if line.item_id:
                product = Product.objects.select_for_update().filter(pk=line.item_id).first()
            if product is None:
                product = Product.objects.select_for_update().filter(name=line.name).first()
            if product is not None:
                product.stock += line.qty
                product.save(update_fields=['stock'])
                restored.append({'id': product.id, 'name': product.name, 'qty': line.qty, 'stock': product.stock})

        order.status = 'Cancelled'
        order.cancelled_at = timezone.now()
        order.save(update_fields=['status', 'cancelled_at'])
        payload = OrderSerializer(order).data
        payload['restored_items'] = restored
        return Response(payload)


class OrderFeedbackView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related('items'), pk=pk, user=request.user)
        serializer = OrderFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order.feedback_rating = serializer.validated_data['rating']
        order.feedback_comment = serializer.validated_data.get('comment', '').strip()
        order.save(update_fields=['feedback_rating', 'feedback_comment'])
        return Response(OrderSerializer(order).data)


def _profile_payload(user):
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return {
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
        'phone': profile.phone,
        'theme': profile.theme,
        'language': profile.language,
        'notify_orders': profile.notify_orders,
        'notify_offers': profile.notify_offers,
        'notify_sms': profile.notify_sms,
        'date_joined': user.date_joined,
    }


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(_profile_payload(request.user))

    def patch(self, request):
        serializer = ProfileSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user
        profile, _ = UserProfile.objects.get_or_create(user=user)

        for field in ('first_name', 'last_name', 'email'):
            if field in data:
                setattr(user, field, data[field])
        user.save()

        for field in ('phone', 'theme', 'language', 'notify_orders', 'notify_offers', 'notify_sms'):
            if field in data:
                setattr(profile, field, data[field])
        profile.save()

        return Response(_profile_payload(user))

    def delete(self, request):
        request.user.delete()
        return Response({'detail': 'Account deleted permanently.'}, status=status.HTTP_200_OK)


class SavedAddressListCreateView(generics.ListCreateAPIView):
    serializer_class = SavedAddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedAddress.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        is_default = serializer.validated_data.get('is_default', False)
        if is_default or not SavedAddress.objects.filter(user=self.request.user).exists():
            SavedAddress.objects.filter(user=self.request.user).update(is_default=False)
            serializer.save(user=self.request.user, is_default=True)
        else:
            serializer.save(user=self.request.user)


class SavedAddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SavedAddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedAddress.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        if serializer.validated_data.get('is_default', False):
            SavedAddress.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save()
