from rest_framework import serializers
from .models import Client, WasteBag, PickupRequest, ClientFeedback


class ClientProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for client profile
    """
    user = serializers.SerializerMethodField()
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = Client
        fields = '__all__'
    
    def get_user(self, obj):
        return {
            'id': obj.user.id,
            'username': obj.user.username,
            'email': obj.user.email,
            'first_name': obj.user.first_name,
            'last_name': obj.user.last_name,
            'phone_number': obj.user.phone_number,
        }


class ClientUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating client profile
    """
    class Meta:
        model = Client
        fields = ['address']


class WasteBagSerializer(serializers.ModelSerializer):
    """
    Serializer for waste bags
    """
    class Meta:
        model = WasteBag
        fields = '__all__'
        read_only_fields = ('client', 'created_at')


class PickupRequestSerializer(serializers.ModelSerializer):
    """
    Serializer for pickup requests
    """
    client_name = serializers.SerializerMethodField()
    client_area = serializers.CharField(source='client.area.name', read_only=True)
    class Meta:
        model = PickupRequest
        fields = '__all__'
        read_only_fields = ('client', 'created_at', 'updated_at')

    def get_client_name(self, obj):
        full_name = obj.client.user.get_full_name()
        return full_name or obj.client.user.username


class ClientFeedbackSerializer(serializers.ModelSerializer):
    """
    Serializer for client feedback
    """
    class Meta:
        model = ClientFeedback
        fields = '__all__'
        read_only_fields = ('client', 'created_at')
