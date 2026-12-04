from rest_framework import serializers
from .models import (
    DailyAnalytics, MonthlyAnalytics, YearlyAnalytics,
    WasteContribution, PerformanceMetrics, Report
)


class DailyAnalyticsSerializer(serializers.ModelSerializer):
    """
    Serializer for daily analytics
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = DailyAnalytics
        fields = '__all__'


class MonthlyAnalyticsSerializer(serializers.ModelSerializer):
    """
    Serializer for monthly analytics
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = MonthlyAnalytics
        fields = '__all__'


class YearlyAnalyticsSerializer(serializers.ModelSerializer):
    """
    Serializer for yearly analytics
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = YearlyAnalytics
        fields = '__all__'


class WasteContributionSerializer(serializers.ModelSerializer):
    """
    Serializer for waste contribution
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = WasteContribution
        fields = '__all__'


class PerformanceMetricsSerializer(serializers.ModelSerializer):
    """
    Serializer for performance metrics
    """
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = PerformanceMetrics
        fields = '__all__'


class ReportSerializer(serializers.ModelSerializer):
    """
    Serializer for reports
    """
    generated_by_name = serializers.CharField(source='generated_by.get_full_name', read_only=True)
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = Report
        fields = '__all__'
        read_only_fields = ('generated_by', 'created_at')
