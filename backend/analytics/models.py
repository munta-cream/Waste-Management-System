from django.db import models
from django.db.models import Sum, Count, Avg
from django.utils import timezone
from accounts.models import Area
from waste.models import WasteType, BiogasProduction, FertilizerProduction
from clients.models import WasteBag
from employees.models import CollectionRecord, SortingRecord


class DailyAnalytics(models.Model):
    """
    Model for daily analytics data
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='daily_analytics')
    date = models.DateField()
    total_waste_collected = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    non_biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biogas_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in m³
    fertilizer_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    energy_generated = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kWh
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['area', 'date']
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.area.name} - {self.date}"


class MonthlyAnalytics(models.Model):
    """
    Model for monthly analytics data
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='monthly_analytics')
    year = models.IntegerField()
    month = models.IntegerField()
    total_waste_collected = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    non_biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biogas_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in m³
    fertilizer_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    energy_generated = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kWh
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['area', 'year', 'month']
        ordering = ['-year', '-month']
    
    def __str__(self):
        return f"{self.area.name} - {self.year}/{self.month:02d}"


class YearlyAnalytics(models.Model):
    """
    Model for yearly analytics data
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='yearly_analytics')
    year = models.IntegerField()
    total_waste_collected = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    non_biodegradable_waste = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    biogas_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in m³
    fertilizer_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kg
    energy_generated = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # in kWh
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['area', 'year']
        ordering = ['-year']
    
    def __str__(self):
        return f"{self.area.name} - {self.year}"


class WasteContribution(models.Model):
    """
    Model to track waste contribution by area
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='waste_contributions')
    date = models.DateField()
    biodegradable_contribution = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # percentage
    non_biodegradable_contribution = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # percentage
    total_contribution = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # percentage
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['area', 'date']
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.area.name} - {self.date} - {self.total_contribution}%"


class PerformanceMetrics(models.Model):
    """
    Model for system performance metrics
    """
    METRIC_TYPES = [
        ('collection_efficiency', 'Collection Efficiency'),
        ('sorting_accuracy', 'Sorting Accuracy'),
        ('processing_rate', 'Processing Rate'),
        ('energy_efficiency', 'Energy Efficiency'),
        ('waste_reduction', 'Waste Reduction'),
    ]
    
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='performance_metrics')
    metric_type = models.CharField(max_length=25, choices=METRIC_TYPES)
    value = models.DecimalField(max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=20)
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.area.name} - {self.get_metric_type_display()} - {self.value}{self.unit}"


class Report(models.Model):
    """
    Model for generated reports
    """
    REPORT_TYPES = [
        ('daily', 'Daily Report'),
        ('monthly', 'Monthly Report'),
        ('yearly', 'Yearly Report'),
        ('custom', 'Custom Report'),
    ]
    
    title = models.CharField(max_length=200)
    report_type = models.CharField(max_length=15, choices=REPORT_TYPES)
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='reports', null=True, blank=True)
    start_date = models.DateField()
    end_date = models.DateField()
    file_path = models.CharField(max_length=500)
    generated_by = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='generated_reports')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} - {self.get_report_type_display()}"
