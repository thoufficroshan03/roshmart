from django.db import models
from django.contrib.auth.models import User


class Product(models.Model):
    name = models.CharField(max_length=200)
    brand = models.CharField(max_length=100, blank=True, default='')
    category = models.CharField(max_length=100, default='Mobiles')
    description = models.TextField()
    highlights = models.TextField(blank=True, default='')
    specifications = models.TextField(blank=True, default='')
    warranty = models.CharField(max_length=120, default='1 Year Manufacturer Warranty')
    return_policy = models.CharField(max_length=150, default='7 Days Easy Replacement')
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.3)
    reviews_count = models.PositiveIntegerField(default=0)
    image = models.ImageField(upload_to='products/', null=True, blank=True)
    image_url = models.URLField(max_length=500, blank=True, default='')
    stock = models.PositiveIntegerField(default=10)
    delivery_text = models.CharField(max_length=100, default='Free delivery by Tomorrow')
    is_assured = models.BooleanField(default=True)
    badge = models.CharField(max_length=50, blank=True, default='')

    def __str__(self):
        return self.name


class ProductReview(models.Model):
    product = models.ForeignKey(Product, related_name='reviews', on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    rating = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=120, blank=True, default='')
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f"{self.product.name} ({self.rating}★) by {self.user.username}"


class Restaurant(models.Model):
    name = models.CharField(max_length=200)
    location = models.CharField(max_length=200)
    cuisine = models.CharField(max_length=200, default='South Indian')
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.3)
    reviews_count = models.PositiveIntegerField(default=100)
    delivery_time_mins = models.PositiveIntegerField(default=30)
    delivery_time_label = models.CharField(max_length=40, default='25-35 mins')
    distance_km = models.DecimalField(max_digits=4, decimal_places=1, default=2.5)
    cost_for_two = models.PositiveIntegerField(default=400)
    offer_text = models.CharField(max_length=100, blank=True, default='')
    is_pure_veg = models.BooleanField(default=False)
    is_promoted = models.BooleanField(default=False)
    image = models.ImageField(upload_to='restaurants/', null=True, blank=True)
    image_url = models.URLField(max_length=500, blank=True, default='')

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, related_name='menu_items', on_delete=models.CASCADE)
    name = models.CharField(max_length=200)
    category = models.CharField(max_length=100, default='Main Course')
    description = models.TextField(blank=True, default='')
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.4)
    reviews_count = models.PositiveIntegerField(default=50)
    is_veg = models.BooleanField(default=True)
    is_bestseller = models.BooleanField(default=False)
    image = models.ImageField(upload_to='menu/', null=True, blank=True)
    image_url = models.URLField(max_length=500, blank=True, default='')

    def __str__(self):
        return f"{self.restaurant.name} - {self.name}"


class Order(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    address = models.TextField()
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gst_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=50, default='Cash on Delivery Only')
    status = models.CharField(max_length=50, default='Placed (Cash on Delivery)')
    feedback_rating = models.PositiveSmallIntegerField(null=True, blank=True)
    feedback_comment = models.TextField(blank=True, default='')
    cancelled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order #{self.id} by {self.user.username}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    item_type = models.CharField(max_length=20, default='product')
    item_id = models.PositiveIntegerField(null=True, blank=True)
    name = models.CharField(max_length=200)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    qty = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.qty} x {self.name}"


class UserProfile(models.Model):
    user = models.OneToOneField(User, related_name='profile', on_delete=models.CASCADE)
    phone = models.CharField(max_length=20, blank=True, default='')
    theme = models.CharField(max_length=20, default='light')
    language = models.CharField(max_length=10, default='en')
    notify_orders = models.BooleanField(default=True)
    notify_offers = models.BooleanField(default=True)
    notify_sms = models.BooleanField(default=False)

    def __str__(self):
        return f"Profile({self.user.username})"


class SavedAddress(models.Model):
    user = models.ForeignKey(User, related_name='addresses', on_delete=models.CASCADE)
    label = models.CharField(max_length=40, default='Home')
    full_name = models.CharField(max_length=120, blank=True, default='')
    phone = models.CharField(max_length=20, blank=True, default='')
    address_line = models.TextField()
    city = models.CharField(max_length=80, blank=True, default='')
    pincode = models.CharField(max_length=10, blank=True, default='')
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-is_default', '-id']

    def __str__(self):
        return f"{self.label} — {self.user.username}"
