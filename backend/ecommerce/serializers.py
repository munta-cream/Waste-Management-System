from rest_framework import serializers
from .models import (
    Product, ProductSpecification, Order, OrderItem, Cart, CartItem,
    CustomerReview, ProductSource, Inventory, Discount
)


class ProductSpecificationSerializer(serializers.ModelSerializer):
    """
    Serializer for product specifications
    """
    class Meta:
        model = ProductSpecification
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    """
    Serializer for products
    """
    specifications = ProductSpecificationSerializer(many=True, read_only=True)
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Product
        fields = '__all__'
    
    def get_average_rating(self, obj):
        reviews = obj.reviews.filter(is_approved=True)
        if reviews.exists():
            return sum(review.rating for review in reviews) / reviews.count()
        return 0
    
    def get_review_count(self, obj):
        return obj.reviews.filter(is_approved=True).count()


class ProductManageSerializer(serializers.ModelSerializer):
    """
    Serializer for managing products (create/update)
    """

    class Meta:
        model = Product
        fields = (
            'id',
            'name',
            'product_type',
            'description',
            'price',
            'unit',
            'stock_quantity',
            'is_available',
            'image',
        )

class OrderItemSerializer(serializers.ModelSerializer):
    """
    Serializer for order items
    """
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = OrderItem
        fields = '__all__'


class OrderSerializer(serializers.ModelSerializer):
    """
    Serializer for orders
    """
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = ('order_number', 'created_at', 'updated_at')


class CartItemSerializer(serializers.ModelSerializer):
    """
    Serializer for cart items
    """
    product = ProductSerializer(read_only=True)
    product_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CartItem
        fields = '__all__'


class CartSerializer(serializers.ModelSerializer):
    """
    Serializer for cart
    """
    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()
    
    class Meta:
        model = Cart
        fields = '__all__'
    
    def get_total_items(self, obj):
        return sum(item.quantity for item in obj.items.all())
    
    def get_total_amount(self, obj):
        return sum(item.quantity * item.product.price for item in obj.items.all())


class CustomerReviewSerializer(serializers.ModelSerializer):
    """
    Serializer for customer reviews
    """
    class Meta:
        model = CustomerReview
        fields = '__all__'
        read_only_fields = ('created_at',)


class ProductSourceSerializer(serializers.ModelSerializer):
    """
    Serializer for product sources
    """
    class Meta:
        model = ProductSource
        fields = '__all__'


class InventorySerializer(serializers.ModelSerializer):
    """
    Serializer for inventory
    """
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = Inventory
        fields = '__all__'


class DiscountSerializer(serializers.ModelSerializer):
    """
    Serializer for discounts
    """
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = Discount
        fields = '__all__'
