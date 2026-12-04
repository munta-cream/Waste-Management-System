from django.urls import path
from . import views

urlpatterns = [
    # Products
    path('products/', views.ProductListView.as_view(), name='product-list'),
    path('products/<int:pk>/', views.ProductDetailView.as_view(), name='product-detail'),
    path('products/manage/', views.ProductManageListCreateView.as_view(), name='product-manage-list-create'),
    path('products/manage/<int:pk>/', views.ProductManageDetailView.as_view(), name='product-manage-detail'),
    path('products/<int:pk>/reviews/', views.ProductReviewListView.as_view(), name='product-reviews'),
    
    # Cart
    path('cart/', views.CartView.as_view(), name='cart'),
    path('cart/add/', views.add_to_cart, name='add-to-cart'),
    path('cart/remove/', views.remove_from_cart, name='remove-from-cart'),
    path('cart/update/', views.update_cart_item, name='update-cart-item'),
    path('cart/clear/', views.clear_cart, name='clear-cart'),
    
    # Orders
    path('orders/', views.OrderListView.as_view(), name='order-list'),
    path('orders/create/', views.create_order, name='create-order'),
    path('orders/<int:pk>/', views.OrderDetailView.as_view(), name='order-detail'),
    path('orders/<int:pk>/cancel/', views.cancel_order, name='cancel-order'),
    
    # Reviews
    path('reviews/', views.CustomerReviewListView.as_view(), name='review-list'),
    path('reviews/create/', views.CustomerReviewCreateView.as_view(), name='review-create'),
    path('reviews/<int:pk>/', views.CustomerReviewDetailView.as_view(), name='review-detail'),
    
    # Inventory
    path('inventory/', views.InventoryListView.as_view(), name='inventory-list'),
    path('inventory/<int:pk>/', views.InventoryDetailView.as_view(), name='inventory-detail'),
    path('inventory/<int:pk>/update/', views.update_inventory, name='update-inventory'),
    
    # Discounts
    path('discounts/', views.DiscountListView.as_view(), name='discount-list'),
    path('discounts/<int:pk>/', views.DiscountDetailView.as_view(), name='discount-detail'),
    
    # Dashboard
    path('dashboard/', views.ecommerce_dashboard, name='ecommerce-dashboard'),
]
