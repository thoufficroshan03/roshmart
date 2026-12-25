from django.contrib import admin
from .models import (
    Product, ProductReview, Restaurant, MenuItem, Order, OrderItem,
    UserProfile, SavedAddress,
)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'brand', 'category', 'price', 'original_price', 'rating', 'stock', 'badge')
    list_filter = ('category', 'is_assured', 'badge')
    search_fields = ('name', 'brand', 'description')


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ('product', 'user', 'rating', 'title', 'created_at')
    list_filter = ('rating',)


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'cuisine', 'rating', 'delivery_time_label', 'cost_for_two', 'is_pure_veg')
    list_filter = ('is_pure_veg', 'is_promoted')
    search_fields = ('name', 'location', 'cuisine')


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'restaurant', 'category', 'price', 'is_veg', 'is_bestseller', 'rating')
    list_filter = ('restaurant', 'is_veg', 'is_bestseller', 'category')
    search_fields = ('name', 'description')


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'subtotal', 'delivery_charge', 'gst_amount', 'total_price', 'status', 'feedback_rating', 'created_at')
    list_filter = ('status', 'payment_method')
    inlines = [OrderItemInline]


admin.site.register(OrderItem)
admin.site.register(UserProfile)
admin.site.register(SavedAddress)
