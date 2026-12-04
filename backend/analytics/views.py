from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Sum, Count, Avg
from django.utils import timezone
from datetime import datetime, timedelta
from .models import (
    DailyAnalytics, MonthlyAnalytics, YearlyAnalytics,
    WasteContribution, PerformanceMetrics, Report
)
from .serializers import (
    DailyAnalyticsSerializer, MonthlyAnalyticsSerializer, YearlyAnalyticsSerializer,
    WasteContributionSerializer, PerformanceMetricsSerializer, ReportSerializer
)


class DailyAnalyticsListView(generics.ListAPIView):
    """
    View for listing daily analytics
    """
    serializer_class = DailyAnalyticsSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return DailyAnalytics.objects.all().order_by('-date')


class MonthlyAnalyticsListView(generics.ListAPIView):
    """
    View for listing monthly analytics
    """
    serializer_class = MonthlyAnalyticsSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return MonthlyAnalytics.objects.all().order_by('-year', '-month')


class YearlyAnalyticsListView(generics.ListAPIView):
    """
    View for listing yearly analytics
    """
    serializer_class = YearlyAnalyticsSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return YearlyAnalytics.objects.all().order_by('-year')


class PerformanceMetricsListView(generics.ListCreateAPIView):
    """
    View for listing and creating performance metrics
    """
    serializer_class = PerformanceMetricsSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return PerformanceMetrics.objects.all().order_by('-date')


class PerformanceMetricsCreateView(generics.CreateAPIView):
    """
    View for creating performance metrics
    """
    serializer_class = PerformanceMetricsSerializer
    permission_classes = [permissions.IsAuthenticated]


class WasteContributionListView(generics.ListAPIView):
    """
    View for listing waste contribution
    """
    serializer_class = WasteContributionSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return WasteContribution.objects.all().order_by('-date')


class ReportListView(generics.ListCreateAPIView):
    """
    View for listing and creating reports
    """
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Report.objects.all().order_by('-created_at')


class ReportCreateView(generics.CreateAPIView):
    """
    View for creating reports
    """
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        serializer.save(generated_by=self.request.user)


class ReportDetailView(generics.RetrieveAPIView):
    """
    View for report detail
    """
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Report.objects.all()


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def download_report(request, pk):
    """
    View for downloading reports
    """
    try:
        report = Report.objects.get(pk=pk)
        # Here you would implement the actual file download logic
        return Response({'file_path': report.file_path})
    except Report.DoesNotExist:
        return Response({'error': 'Report not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def waste_by_area_chart(request):
    """
    View for waste by area chart data
    """
    # Get waste data by area for the last 30 days
    end_date = timezone.now().date()
    start_date = end_date - timedelta(days=30)
    
    # This would typically involve complex queries to get waste data by area
    # For now, returning sample data
    chart_data = {
        'labels': ['Area A', 'Area B', 'Area C', 'Area D'],
        'datasets': [{
            'label': 'Waste Collected (kg)',
            'data': [1200, 980, 1500, 1100],
            'backgroundColor': ['#2e7d32', '#1976d2', '#ed6c02', '#9c27b0']
        }]
    }
    
    return Response(chart_data)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def biodegradable_contribution_chart(request):
    """
    View for biodegradable waste contribution chart
    """
    # Get biodegradable waste contribution data
    chart_data = {
        'labels': ['Area A', 'Area B', 'Area C', 'Area D'],
        'datasets': [{
            'label': 'Biodegradable Waste (%)',
            'data': [65, 70, 60, 75],
            'backgroundColor': ['#4caf50', '#66bb6a', '#81c784', '#a5d6a7']
        }]
    }
    
    return Response(chart_data)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def production_trends_chart(request):
    """
    View for production trends chart
    """
    # Get production trends data
    chart_data = {
        'labels': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        'datasets': [
            {
                'label': 'Biogas (m³)',
                'data': [1200, 1350, 1100, 1500, 1400, 1600],
                'borderColor': '#2e7d32',
                'backgroundColor': 'rgba(46, 125, 50, 0.1)'
            },
            {
                'label': 'Fertilizer (kg)',
                'data': [800, 950, 750, 1100, 1000, 1200],
                'borderColor': '#ed6c02',
                'backgroundColor': 'rgba(237, 108, 2, 0.1)'
            }
        ]
    }
    
    return Response(chart_data)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def analytics_dashboard(request):
    """
    Analytics dashboard with real-time data from all system components.
    Calculates actual metrics from waste collection, processing, and production records.
    """
    from clients.models import WasteBag, PickupRequest
    from employees.models import CollectionRecord
    from waste.models import BiogasProduction, FertilizerProduction, WasteInventory
    
    today = timezone.now().date()
    month_start = today.replace(day=1)
    
    # Calculate total waste collected (from collection records)
    total_waste_collected = CollectionRecord.objects.aggregate(
        total=Sum('total_bags')
    )['total'] or 0
    # Convert bags to kg (assuming ~5kg per bag)
    total_waste_collected_kg = float(total_waste_collected) * 5
    
    # Calculate biogas production (sum of all biogas records)
    biogas_total = BiogasProduction.objects.aggregate(
        total_volume=Sum('biogas_volume'),
        total_energy=Sum('energy_generated')
    )
    biogas_produced_m3 = float(biogas_total['total_volume'] or 0)
    biogas_energy_kwh = float(biogas_total['total_energy'] or 0)
    
    # Calculate fertilizer production
    fertilizer_total = FertilizerProduction.objects.aggregate(
        total=Sum('quantity_produced')
    )
    fertilizer_produced_kg = float(fertilizer_total['total'] or 0)
    
    # Calculate efficiency rate (processed waste / collected waste)
    total_inventory_kg = WasteInventory.objects.aggregate(
        total=Sum('current_stock')
    )['total'] or 0
    efficiency_rate = 0
    if total_waste_collected_kg > 0:
        efficiency_rate = min(100, (float(total_inventory_kg) / total_waste_collected_kg) * 100)
    
    # Get today's analytics
    today_analytics = DailyAnalytics.objects.filter(date=today).first()
    
    # Get monthly summary
    current_month = today.month
    current_year = today.year
    monthly_analytics = MonthlyAnalytics.objects.filter(
        year=current_year, month=current_month
    ).first()
    
    # Get performance metrics (last 30 days)
    performance_metrics = PerformanceMetrics.objects.filter(
        date__gte=today - timedelta(days=30)
    ).order_by('-date')[:10]
    
    dashboard_data = {
        'today_analytics': DailyAnalyticsSerializer(today_analytics).data if today_analytics else None,
        'monthly_analytics': MonthlyAnalyticsSerializer(monthly_analytics).data if monthly_analytics else None,
        'performance_metrics': PerformanceMetricsSerializer(performance_metrics, many=True).data,
        'summary': {
            'total_waste_collected': round(total_waste_collected_kg, 2),
            'biogas_produced': round(biogas_produced_m3, 2),
            'biogas_energy': round(biogas_energy_kwh, 2),
            'fertilizer_produced': round(fertilizer_produced_kg, 2),
            'efficiency_rate': round(efficiency_rate, 1),
        }
    }
    
    return Response(dashboard_data)