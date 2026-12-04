from django.db import models
from accounts.models import User, Area


class Employee(models.Model):
    """
    Model for waste management employees
    """
    EMPLOYEE_TYPES = [
        ('collector', 'Collector'),
        ('sorter', 'Sorter'),
        ('lister', 'Lister'),
        ('monitor', 'Monitor'),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    employee_type = models.CharField(max_length=15, choices=EMPLOYEE_TYPES)
    employee_id = models.CharField(max_length=20, unique=True)
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='employees')
    hire_date = models.DateField()
    salary = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    
    def __str__(self):
        return f"{self.user.get_full_name()} - {self.get_employee_type_display()}"


class Shift(models.Model):
    """
    Model for employee shifts
    """
    SHIFT_TYPES = [
        ('morning', 'Morning (6:00 AM - 2:00 PM)'),
        ('afternoon', 'Afternoon (2:00 PM - 10:00 PM)'),
        ('night', 'Night (10:00 PM - 6:00 AM)'),
    ]
    
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='shifts')
    shift_type = models.CharField(max_length=15, choices=SHIFT_TYPES)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_completed = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['-date', 'start_time']
    
    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.get_shift_type_display()} - {self.date}"


class Attendance(models.Model):
    """
    Model for employee attendance tracking
    """
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance')
    date = models.DateField()
    check_in = models.DateTimeField(null=True, blank=True)
    check_out = models.DateTimeField(null=True, blank=True)
    hours_worked = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    is_present = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    
    class Meta:
        unique_together = ['employee', 'date']
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.date}"


class LeaveRequest(models.Model):
    """
    Model for employee leave requests
    """
    LEAVE_TYPES = [
        ('sick', 'Sick Leave'),
        ('vacation', 'Vacation'),
        ('personal', 'Personal'),
        ('emergency', 'Emergency'),
    ]
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='leave_requests')
    leave_type = models.CharField(max_length=15, choices=LEAVE_TYPES)
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    admin_notes = models.TextField(blank=True)
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_leaves')
    
    class Meta:
        ordering = ['-requested_at']
    
    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.leave_type} - {self.start_date}"


class CollectionRecord(models.Model):
    """
    Model for waste collection records by collectors
    """
    collector = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='collection_records')
    client = models.ForeignKey('clients.Client', on_delete=models.CASCADE, related_name='collection_records')
    pickup_request = models.ForeignKey('clients.PickupRequest', on_delete=models.CASCADE, related_name='collection_record', null=True, blank=True)
    collection_date = models.DateTimeField()
    biodegradable_bags = models.PositiveIntegerField(default=0)
    non_biodegradable_bags = models.PositiveIntegerField(default=0)
    total_bags = models.PositiveIntegerField()
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-collection_date']
    
    def __str__(self):
        return f"{self.collector.user.get_full_name()} - {self.client.user.get_full_name()} - {self.collection_date.date()}"


class SortingRecord(models.Model):
    """
    Model for waste sorting records by sorters
    """
    sorter = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='sorting_records')
    collection_record = models.ForeignKey(CollectionRecord, on_delete=models.CASCADE, related_name='sorting_records')
    biodegradable_processed = models.PositiveIntegerField(default=0)
    non_biodegradable_processed = models.PositiveIntegerField(default=0)
    sorting_date = models.DateTimeField()
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-sorting_date']
    
    def __str__(self):
        return f"{self.sorter.user.get_full_name()} - {self.sorting_date.date()}"