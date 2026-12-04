from django.urls import path
from . import views

urlpatterns = [
    # Waste Types
    path('types/', views.WasteTypeListView.as_view(), name='waste-type-list'),
    path('types/<int:pk>/', views.WasteTypeDetailView.as_view(), name='waste-type-detail'),
    
    # Waste Processing
    path('processing/', views.WasteProcessingListView.as_view(), name='waste-processing-list'),
    path('processing/create/', views.WasteProcessingCreateView.as_view(), name='waste-processing-create'),
    path('processing/<int:pk>/', views.WasteProcessingDetailView.as_view(), name='waste-processing-detail'),
    
    # Biogas Production
    path('biogas/', views.BiogasProductionListView.as_view(), name='biogas-production-list'),
    path('biogas/create/', views.BiogasProductionCreateView.as_view(), name='biogas-production-create'),
    path('biogas/<int:pk>/', views.BiogasProductionDetailView.as_view(), name='biogas-production-detail'),
    
    # Fertilizer Production
    path('fertilizer/', views.FertilizerProductionListView.as_view(), name='fertilizer-production-list'),
    path('fertilizer/create/', views.FertilizerProductionCreateView.as_view(), name='fertilizer-production-create'),
    path('fertilizer/<int:pk>/', views.FertilizerProductionDetailView.as_view(), name='fertilizer-production-detail'),
    
    # Waste Inventory
    path('inventory/', views.WasteInventoryListView.as_view(), name='waste-inventory-list'),
    path('inventory/create/', views.WasteInventoryCreateView.as_view(), name='waste-inventory-create'),
    path('inventory/<int:pk>/', views.WasteInventoryDetailView.as_view(), name='waste-inventory-detail'),
    path('inventory/<int:pk>/update/', views.update_inventory, name='update-inventory'),
    
    # Waste Disposal
    path('disposal/', views.WasteDisposalListView.as_view(), name='waste-disposal-list'),
    path('disposal/create/', views.WasteDisposalCreateView.as_view(), name='waste-disposal-create'),
    path('disposal/<int:pk>/', views.WasteDisposalDetailView.as_view(), name='waste-disposal-detail'),
]
