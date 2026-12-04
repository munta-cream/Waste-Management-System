from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Sum, Count
from rest_framework.exceptions import PermissionDenied
from .models import (
    Product, ProductSpecification, Order, OrderItem, Cart, CartItem,
    CustomerReview, ProductSource, Inventory, Discount
)
from .serializers import (
    ProductSerializer, ProductSpecificationSerializer, OrderSerializer,
    OrderItemSerializer, CartSerializer, CartItemSerializer,
    CustomerReviewSerializer, InventorySerializer, DiscountSerializer,
    ProductManageSerializer
)

def ensure_ecommerce_manager(user):
    """
    Utility to ensure the requesting user is allowed to manage ecommerce data.
    """
    if getattr(user, 'user_type', None) == 'admin':
        return

    employee_profile = getattr(user, 'employee_profile', None)
    if employee_profile and employee_profile.employee_type == 'monitor':
        return

    raise PermissionDenied('You do not have permission to manage e-commerce resources.')


class ProductListView(generics.ListAPIView):
    """
    View for listing products
    """
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Product.objects.filter(is_available=True)


class ProductDetailView(generics.RetrieveAPIView):
    """
    View for product detail
    """
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Product.objects.all()


class ProductManageListCreateView(generics.ListCreateAPIView):
    """
    Management view for listing and creating products (admin/monitor)
    """
    serializer_class = ProductManageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        ensure_ecommerce_manager(self.request.user)
        return Product.objects.all().order_by('-created_at')

    def perform_create(self, serializer):
        ensure_ecommerce_manager(self.request.user)
        product = serializer.save()
        # Ensure inventory record exists
        Inventory.objects.get_or_create(
            product=product,
            defaults={
                'current_stock': serializer.validated_data.get('stock_quantity', 0),
                'reserved_stock': 0,
                'minimum_stock': 0,
            },
        )


class ProductManageDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Management view for updating products (admin/monitor)
    """
    serializer_class = ProductManageSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Product.objects.all()

    def perform_update(self, serializer):
        ensure_ecommerce_manager(self.request.user)
        product = serializer.save()
        inventory, _ = Inventory.objects.get_or_create(
            product=product,
            defaults={
                'current_stock': product.stock_quantity,
                'reserved_stock': 0,
                'minimum_stock': 0,
            },
        )
        inventory.current_stock = product.stock_quantity
        inventory.save()

    def perform_destroy(self, instance):
        ensure_ecommerce_manager(self.request.user)
        return super().perform_destroy(instance)


class ProductReviewListView(generics.ListCreateAPIView):
    """
    View for listing and creating product reviews
    """
    serializer_class = CustomerReviewSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        product_id = self.kwargs['pk']
        return CustomerReview.objects.filter(product_id=product_id, is_approved=True)
    
    def perform_create(self, serializer):
        product_id = self.kwargs['pk']
        product = get_object_or_404(Product, pk=product_id)
        serializer.save(product=product)


class CartView(generics.RetrieveAPIView):
    """
    View for cart
    """
    serializer_class = CartSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        cart, created = Cart.objects.get_or_create(session_key=self.request.session.session_key)
        return cart


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def add_to_cart(request):
    """
    View for adding items to cart
    """
    product_id = request.data.get('product_id')
    quantity = request.data.get('quantity', 1)
    
    product = get_object_or_404(Product, pk=product_id)
    cart, created = Cart.objects.get_or_create(session_key=request.session.session_key)
    
    cart_item, created = CartItem.objects.get_or_create(
        cart=cart,
        product=product,
        defaults={'quantity': quantity}
    )
    
    if not created:
        cart_item.quantity += quantity
        cart_item.save()
    
    return Response({'message': 'Item added to cart successfully'})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def remove_from_cart(request):
    """
    View for removing items from cart
    """
    product_id = request.data.get('product_id')
    cart = get_object_or_404(Cart, session_key=request.session.session_key)
    
    try:
        cart_item = CartItem.objects.get(cart=cart, product_id=product_id)
        cart_item.delete()
        return Response({'message': 'Item removed from cart successfully'})
    except CartItem.DoesNotExist:
        return Response({'error': 'Item not found in cart'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def update_cart_item(request):
    """
    View for updating cart item quantity
    """
    product_id = request.data.get('product_id')
    quantity = request.data.get('quantity')
    
    cart = get_object_or_404(Cart, session_key=request.session.session_key)
    cart_item = get_object_or_404(CartItem, cart=cart, product_id=product_id)
    
    if quantity <= 0:
        cart_item.delete()
        return Response({'message': 'Item removed from cart'})
    
    cart_item.quantity = quantity
    cart_item.save()
    
    return Response({'message': 'Cart item updated successfully'})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def clear_cart(request):
    """
    View for clearing cart
    """
    cart = get_object_or_404(Cart, session_key=request.session.session_key)
    cart.items.all().delete()
    return Response({'message': 'Cart cleared successfully'})


class OrderListView(generics.ListCreateAPIView):
    """
    View for listing and creating orders
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Order.objects.all().order_by('-created_at')


class OrderDetailView(generics.RetrieveAPIView):
    """
    View for order detail
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Order.objects.all()


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def create_order(request):
    """
    View for creating order
    """
    cart = get_object_or_404(Cart, session_key=request.session.session_key)
    cart_items = cart.items.all()
    
    if not cart_items.exists():
        return Response({'error': 'Cart is empty'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Create order
    order_data = request.data
    order = Order.objects.create(
        order_number=f"ORD-{timezone.now().strftime('%Y%m%d%H%M%S')}",
        customer_name=order_data.get('customer_name'),
        customer_email=order_data.get('customer_email'),
        customer_phone=order_data.get('customer_phone'),
        shipping_address=order_data.get('shipping_address'),
        total_amount=0  # Will be calculated
    )
    
    total_amount = 0
    for cart_item in cart_items:
        OrderItem.objects.create(
            order=order,
            product=cart_item.product,
            quantity=cart_item.quantity,
            unit_price=cart_item.product.price,
            total_price=cart_item.quantity * cart_item.product.price
        )
        total_amount += cart_item.quantity * cart_item.product.price
    
    order.total_amount = total_amount
    order.save()
    
    # Clear cart
    cart.items.all().delete()
    
    return Response({'message': 'Order created successfully', 'order_id': order.id})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def cancel_order(request, pk):
    """
    View for canceling order
    """
    order = get_object_or_404(Order, pk=pk)
    
    if order.status in ['pending', 'confirmed']:
        order.status = 'cancelled'
        order.save()
        return Response({'message': 'Order cancelled successfully'})
    else:
        return Response({'error': 'Cannot cancel this order'}, status=status.HTTP_400_BAD_REQUEST)


class CustomerReviewListView(generics.ListCreateAPIView):
    """
    View for listing and creating customer reviews
    """
    serializer_class = CustomerReviewSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return CustomerReview.objects.filter(is_approved=True).order_by('-created_at')


class CustomerReviewCreateView(generics.CreateAPIView):
    """
    View for creating customer reviews
    """
    serializer_class = CustomerReviewSerializer
    permission_classes = [permissions.IsAuthenticated]


class CustomerReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for customer review detail
    """
    serializer_class = CustomerReviewSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = CustomerReview.objects.all()


class InventoryListView(generics.ListAPIView):
    """
    View for listing inventory
    """
    serializer_class = InventorySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Inventory.objects.all()


class InventoryDetailView(generics.RetrieveAPIView):
    """
    View for inventory detail
    """
    serializer_class = InventorySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Inventory.objects.all()


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_inventory(request, pk):
    """
    View for updating inventory
    """
    inventory = get_object_or_404(Inventory, pk=pk)
    serializer = InventorySerializer(inventory, data=request.data, partial=True)
    
    if serializer.is_valid():
        serializer.save()
        return Response({'message': 'Inventory updated successfully'})
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DiscountListView(generics.ListAPIView):
    """
    View for listing discounts
    """
    serializer_class = DiscountSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Discount.objects.filter(is_active=True)


class DiscountDetailView(generics.RetrieveAPIView):
    """
    View for discount detail
    """
    serializer_class = DiscountSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Discount.objects.all()


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def ecommerce_dashboard(request):
    """
    View for ecommerce dashboard data
    """
    # Get statistics
    total_products = Product.objects.count()
    active_orders = Order.objects.exclude(status__in=['cancelled', 'delivered']).count()
    total_revenue = Order.objects.filter(status='delivered').aggregate(
        total=Sum('total_amount')
    )['total'] or 0
    
    # Get recent orders
    recent_orders = Order.objects.order_by('-created_at')[:5]
    
    # Get top products
    top_products = Product.objects.annotate(
        total_orders=Count('order_items')
    ).order_by('-total_orders')[:5]
    
    dashboard_data = {
        'statistics': {
            'total_products': total_products,
            'active_orders': active_orders,
            'total_revenue': float(total_revenue),
        },
        'recent_orders': OrderSerializer(recent_orders, many=True).data,
        'top_products': ProductSerializer(top_products, many=True).data,
    }
    
    return Response(dashboard_data)