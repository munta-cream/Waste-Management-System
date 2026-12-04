from django.db import models
from accounts.models import Area
from employees.models import Employee


class WasteType(models.Model):
    """
    Model for different types of waste
    """
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_biodegradable = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.name


class WasteProcessing(models.Model):
    """
    Model for waste processing records
    """
    PROCESSING_TYPES = [
        ('composting', 'Composting'),
        ('recycling', 'Recycling'),
        ('incineration', 'Incineration'),
        ('landfill', 'Landfill'),
    ]
    
    waste_type = models.ForeignKey(WasteType, on_delete=models.CASCADE, related_name='processings')
    processing_type = models.CharField(max_length=20, choices=PROCESSING_TYPES)
    quantity_processed = models.DecimalField(max_digits=10, decimal_places=2)  # in kg
    processing_date = models.DateTimeField()
    processed_by = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='waste_processings')
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='waste_processings')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-processing_date']
    
    def __str__(self):
        return f"{self.waste_type.name} - {self.processing_type} - {self.processing_date.date()}"


class BiogasProduction(models.Model):
    """
    Model for biogas production tracking
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='biogas_productions')
    production_date = models.DateField()
    biogas_volume = models.DecimalField(max_digits=10, decimal_places=2)  # in cubic meters
    methane_percentage = models.DecimalField(max_digits=5, decimal_places=2)  # percentage
    energy_generated = models.DecimalField(max_digits=10, decimal_places=2)  # in kWh
    recorded_by = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='biogas_recordings')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-production_date']
        unique_together = ['area', 'production_date']
    
    def __str__(self):
        return f"{self.area.name} - {self.production_date} - {self.biogas_volume}m³"


class FertilizerProduction(models.Model):
    """
    Model for fertilizer production tracking
    """
    FERTILIZER_TYPES = [
        ('compost', 'Compost'),
        ('organic', 'Organic Fertilizer'),
        ('bio_fertilizer', 'Bio Fertilizer'),
    ]
    
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='fertilizer_productions')
    production_date = models.DateField()
    fertilizer_type = models.CharField(max_length=20, choices=FERTILIZER_TYPES)
    quantity_produced = models.DecimalField(max_digits=10, decimal_places=2)  # in kg
    quality_grade = models.CharField(max_length=10, blank=True)  # A, B, C grade
    recorded_by = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='fertilizer_recordings')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-production_date']
    
    def __str__(self):
        return f"{self.area.name} - {self.fertilizer_type} - {self.production_date}"


class WasteInventory(models.Model):
    """
    Model for waste inventory tracking
    """
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='waste_inventory')
    waste_type = models.ForeignKey(WasteType, on_delete=models.CASCADE, related_name='inventory')
    current_stock = models.DecimalField(max_digits=10, decimal_places=2)  # in kg
    last_updated = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='inventory_updates')
    
    class Meta:
        unique_together = ['area', 'waste_type']
        ordering = ['area', 'waste_type']
    
    def __str__(self):
        return f"{self.area.name} - {self.waste_type.name} - {self.current_stock}kg"


class WasteDisposal(models.Model):
    """
    Model for waste disposal tracking
    """
    DISPOSAL_METHODS = [
        ('landfill', 'Landfill'),
        ('incineration', 'Incineration'),
        ('recycling', 'Recycling'),
        ('composting', 'Composting'),
    ]
    
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='waste_disposals')
    waste_type = models.ForeignKey(WasteType, on_delete=models.CASCADE, related_name='disposals')
    disposal_method = models.CharField(max_length=20, choices=DISPOSAL_METHODS)
    quantity_disposed = models.DecimalField(max_digits=10, decimal_places=2)  # in kg
    disposal_date = models.DateTimeField()
    disposal_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    disposed_by = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='waste_disposals')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-disposal_date']
    
    def __str__(self):
        return f"{self.area.name} - {self.waste_type.name} - {self.disposal_method} - {self.disposal_date.date()}"