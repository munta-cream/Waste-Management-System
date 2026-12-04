from django.urls import path
from . import views

urlpatterns = [
    # Analytics Data
    path('daily/', views.DailyAnalyticsListView.as_view(), name='daily-analytics-list'),
    path('monthly/', views.MonthlyAnalyticsListView.as_view(), name='monthly-analytics-list'),
    path('yearly/', views.YearlyAnalyticsListView.as_view(), name='yearly-analytics-list'),
    
    # Performance Metrics
    path('metrics/', views.PerformanceMetricsListView.as_view(), name='performance-metrics-list'),
    path('metrics/create/', views.PerformanceMetricsCreateView.as_view(), name='performance-metrics-create'),
    
    # Waste Contribution
    path('contribution/', views.WasteContributionListView.as_view(), name='waste-contribution-list'),
    
    # Reports
    path('reports/', views.ReportListView.as_view(), name='report-list'),
    path('reports/create/', views.ReportCreateView.as_view(), name='report-create'),
    path('reports/<int:pk>/', views.ReportDetailView.as_view(), name='report-detail'),
    path('reports/<int:pk>/download/', views.download_report, name='download-report'),
    
    # Charts and Graphs
    path('charts/waste-by-area/', views.waste_by_area_chart, name='waste-by-area-chart'),
    path('charts/biodegradable-contribution/', views.biodegradable_contribution_chart, name='biodegradable-contribution-chart'),
    path('charts/production-trends/', views.production_trends_chart, name='production-trends-chart'),
    
    # Dashboard
    path('dashboard/', views.analytics_dashboard, name='analytics-dashboard'),
]
