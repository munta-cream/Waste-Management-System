from rest_framework import serializers
from .models import (
    WasteType, WasteProcessing, BiogasProduction, FertilizerProduction,
    WasteInventory, WasteDisposal
)


class WasteTypeSerializer(serializers.ModelSerializer):
    """
    Serializer for waste types
    """
    class Meta:
        model = WasteType
        fields = '__all__'


class WasteProcessingSerializer(serializers.ModelSerializer):
    """
    Serializer for waste processing
    """
    waste_type_name = serializers.CharField(source='waste_type.name', read_only=True)
    processed_by_name = serializers.CharField(source='processed_by.user.get_full_name', read_only=True)
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = WasteProcessing
        fields = '__all__'


class BiogasProductionSerializer(serializers.ModelSerializer):
    """
    Serializer for biogas production
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.user.get_full_name', read_only=True)
    
    class Meta:
        model = BiogasProduction
        fields = '__all__'


class FertilizerProductionSerializer(serializers.ModelSerializer):
    """
    Serializer for fertilizer production
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.user.get_full_name', read_only=True)
    
    class Meta:
        model = FertilizerProduction
        fields = '__all__'


class WasteInventorySerializer(serializers.ModelSerializer):
    """
    Serializer for waste inventory
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    waste_type_name = serializers.CharField(source='waste_type.name', read_only=True)
    updated_by_name = serializers.CharField(source='updated_by.user.get_full_name', read_only=True)
    
    class Meta:
        model = WasteInventory
        fields = '__all__'


class WasteDisposalSerializer(serializers.ModelSerializer):
    """
    Serializer for waste disposal
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    waste_type_name = serializers.CharField(source='waste_type.name', read_only=True)
    disposed_by_name = serializers.CharField(source='disposed_by.user.get_full_name', read_only=True)
    
    class Meta:
        model = WasteDisposal
        fields = '__all__'
