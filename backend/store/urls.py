from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, ProductListView, ProductReviewListCreateView,
    RestaurantListView, OrderListCreateView, OrderCancelView, OrderFeedbackView,
    ProfileView, SavedAddressListCreateView, SavedAddressDetailView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('products/', ProductListView.as_view(), name='products'),
    path('products/<int:pk>/reviews/', ProductReviewListCreateView.as_view(), name='product_reviews'),
    path('restaurants/', RestaurantListView.as_view(), name='restaurants'),
    path('orders/', OrderListCreateView.as_view(), name='orders'),
    path('orders/<int:pk>/cancel/', OrderCancelView.as_view(), name='order_cancel'),
    path('orders/<int:pk>/feedback/', OrderFeedbackView.as_view(), name='order_feedback'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('addresses/', SavedAddressListCreateView.as_view(), name='addresses'),
    path('addresses/<int:pk>/', SavedAddressDetailView.as_view(), name='address_detail'),
]
