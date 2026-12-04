from django.db import models
from accounts.models import User, Area


class Client(models.Model):
    """
    Model for waste management clients
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='client_profile')
    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name='clients')
    address = models.TextField()
    plastic_bags_received = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    registration_date = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.get_full_name()} - {self.area.name}"


class WasteBag(models.Model):
    """
    Model to track waste bags provided by clients
    """
    BAG_TYPES = [
        ('biodegradable', 'Biodegradable'),
        ('non_biodegradable', 'Non-Biodegradable'),
        ('mixed', 'Mixed'),
    ]
    
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='waste_bags')
    bag_type = models.CharField(max_length=20, choices=BAG_TYPES)
    quantity = models.PositiveIntegerField(default=1)
    date_provided = models.DateField()
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-date_provided']
    
    def __str__(self):
        return f"{self.client.user.get_full_name()} - {self.bag_type} - {self.date_provided}"


class PickupRequest(models.Model):
    """
    Model for client pickup requests
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='pickup_requests')
    requested_date = models.DateField()
    preferred_time = models.TimeField()
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.client.user.get_full_name()} - {self.requested_date} ({self.status})"


class ClientFeedback(models.Model):
    """
    Model for client feedback and ratings
    """
    RATING_CHOICES = [
        (1, 'Very Poor'),
        (2, 'Poor'),
        (3, 'Average'),
        (4, 'Good'),
        (5, 'Excellent'),
    ]
    
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='feedbacks')
    rating = models.IntegerField(choices=RATING_CHOICES)
    feedback_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.client.user.get_full_name()} - {self.rating}/5"