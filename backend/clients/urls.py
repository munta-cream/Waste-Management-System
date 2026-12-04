from django.urls import path
from . import views

urlpatterns = [
    # Client Profile
    path('profile/', views.ClientProfileView.as_view(), name='client-profile'),
    path('profile/update/', views.ClientUpdateView.as_view(), name='client-update'),
    
    # Waste Bags
    path('waste-bags/', views.WasteBagListView.as_view(), name='waste-bag-list'),
    path('waste-bags/create/', views.WasteBagCreateView.as_view(), name='waste-bag-create'),
    path('waste-bags/<int:pk>/', views.WasteBagDetailView.as_view(), name='waste-bag-detail'),
    
    # Pickup Requests
    path('pickup-requests/', views.PickupRequestListView.as_view(), name='pickup-request-list'),
    path('pickup-requests/create/', views.PickupRequestCreateView.as_view(), name='pickup-request-create'),
    path('pickup-requests/<int:pk>/', views.PickupRequestDetailView.as_view(), name='pickup-request-detail'),
    path('pickup-requests/<int:pk>/cancel/', views.cancel_pickup_request, name='cancel-pickup-request'),
    
    # Feedback
    path('feedback/', views.ClientFeedbackListView.as_view(), name='client-feedback-list'),
    path('feedback/create/', views.ClientFeedbackCreateView.as_view(), name='client-feedback-create'),
    
    # Dashboard
    path('dashboard/', views.client_dashboard, name='client-dashboard'),
]
