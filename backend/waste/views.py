from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import (
    WasteType, WasteProcessing, BiogasProduction, FertilizerProduction,
    WasteInventory, WasteDisposal
)
from .serializers import (
    WasteTypeSerializer, WasteProcessingSerializer, BiogasProductionSerializer,
    FertilizerProductionSerializer, WasteInventorySerializer, WasteDisposalSerializer
)


class WasteTypeListView(generics.ListAPIView):
    """
    View for listing waste types
    """
    serializer_class = WasteTypeSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteType.objects.all()


class WasteTypeDetailView(generics.RetrieveAPIView):
    """
    View for waste type detail
    """
    serializer_class = WasteTypeSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteType.objects.all()


class WasteProcessingListView(generics.ListAPIView):
    """
    View for listing waste processing
    """
    serializer_class = WasteProcessingSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteProcessing.objects.all()


class WasteProcessingCreateView(generics.CreateAPIView):
    """
    View for creating waste processing
    """
    serializer_class = WasteProcessingSerializer
    permission_classes = [permissions.IsAuthenticated]


class WasteProcessingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for waste processing detail
    """
    serializer_class = WasteProcessingSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteProcessing.objects.all()


class BiogasProductionListView(generics.ListAPIView):
    """
    View for listing biogas production
    """
    serializer_class = BiogasProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = BiogasProduction.objects.all()


class BiogasProductionCreateView(generics.CreateAPIView):
    """
    View for creating biogas production records.
    If a record already exists for the same area+date, it updates the existing record.
    """
    serializer_class = BiogasProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        from employees.models import Employee
        from django.db import transaction
        from rest_framework import status
        from decimal import Decimal
        
        employee = get_object_or_404(Employee, user=request.user)
        area_id = request.data.get('area')
        production_date = request.data.get('production_date')
        
        if not area_id or not production_date:
            return Response(
                {'error': 'Area and production_date are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from accounts.models import Area
            area = Area.objects.get(pk=area_id)
        except Area.DoesNotExist:
            return Response(
                {'error': 'Invalid area ID.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if record already exists for this area+date
        existing = BiogasProduction.objects.filter(area=area, production_date=production_date).first()
        
        with transaction.atomic():
            if existing:
                # Update existing record (add new values to existing)
                new_volume = Decimal(str(request.data.get('biogas_volume', 0)))
                new_methane = Decimal(str(request.data.get('methane_percentage', 0)))
                new_energy = Decimal(str(request.data.get('energy_generated', 0)))
                
                existing.biogas_volume = Decimal(str(existing.biogas_volume)) + new_volume
                if new_methane > 0:
                    existing.methane_percentage = new_methane
                if new_energy > 0:
                    existing.energy_generated = Decimal(str(existing.energy_generated)) + new_energy
                if request.data.get('notes'):
                    existing.notes = (existing.notes or '') + '\n' + request.data.get('notes', '')
                existing.recorded_by = employee
                existing.save()
                serializer = self.get_serializer(existing)
                return Response(serializer.data, status=status.HTTP_200_OK)
            else:
                # Create new record
                serializer = self.get_serializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                serializer.save(recorded_by=employee)
                return Response(serializer.data, status=status.HTTP_201_CREATED)


class BiogasProductionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for biogas production detail
    """
    serializer_class = BiogasProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = BiogasProduction.objects.all()


class FertilizerProductionListView(generics.ListAPIView):
    """
    View for listing fertilizer production
    """
    serializer_class = FertilizerProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = FertilizerProduction.objects.all()


class FertilizerProductionCreateView(generics.CreateAPIView):
    """
    View for creating fertilizer production records.
    Allows multiple records per area+date for different fertilizer types.
    """
    serializer_class = FertilizerProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        from employees.models import Employee
        employee = get_object_or_404(Employee, user=self.request.user)
        serializer.save(recorded_by=employee)


class FertilizerProductionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for fertilizer production detail
    """
    serializer_class = FertilizerProductionSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = FertilizerProduction.objects.all()


class WasteInventoryListView(generics.ListAPIView):
    """
    View for listing waste inventory
    """
    serializer_class = WasteInventorySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteInventory.objects.all()


class WasteInventoryDetailView(generics.RetrieveAPIView):
    """
    View for waste inventory detail
    """
    serializer_class = WasteInventorySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteInventory.objects.all()


class WasteInventoryCreateView(generics.CreateAPIView):
    """
    View for creating or updating waste inventory (used by Lister to record sorted waste).
    If inventory already exists for area+waste_type, it updates the stock instead of creating duplicate.
    This handles the unique_together constraint gracefully.
    """
    serializer_class = WasteInventorySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        from employees.models import Employee
        from django.db import transaction
        from rest_framework import status
        
        employee = get_object_or_404(Employee, user=request.user)
        area_id = request.data.get('area')
        waste_type_id = request.data.get('waste_type')
        new_stock = request.data.get('current_stock', 0)
        
        if not area_id or not waste_type_id:
            return Response(
                {'error': 'Area and waste type are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from accounts.models import Area
            from .models import WasteType
            area = Area.objects.get(pk=area_id)
            waste_type = WasteType.objects.get(pk=waste_type_id)
        except (Area.DoesNotExist, WasteType.DoesNotExist) as e:
            return Response(
                {'error': f'Invalid area or waste type: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if inventory already exists for this area+waste_type combination
        existing = WasteInventory.objects.filter(area=area, waste_type=waste_type).first()
        
        with transaction.atomic():
            if existing:
                # Update existing inventory (add to current stock)
                from decimal import Decimal
                existing.current_stock = Decimal(str(existing.current_stock)) + Decimal(str(new_stock))
                existing.updated_by = employee
                existing.save()
                serializer = self.get_serializer(existing)
                return Response(serializer.data, status=status.HTTP_200_OK)
            else:
                # Create new inventory record
                serializer = self.get_serializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                serializer.save(updated_by=employee)
                return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_inventory(request, pk):
    """
    View for updating inventory
    """
    inventory = get_object_or_404(WasteInventory, pk=pk)
    serializer = WasteInventorySerializer(inventory, data=request.data, partial=True)
    
    if serializer.is_valid():
        serializer.save()
        return Response({'message': 'Inventory updated successfully'})
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WasteDisposalListView(generics.ListAPIView):
    """
    View for listing waste disposal
    """
    serializer_class = WasteDisposalSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteDisposal.objects.all()


class WasteDisposalCreateView(generics.CreateAPIView):
    """
    View for creating waste disposal
    """
    serializer_class = WasteDisposalSerializer
    permission_classes = [permissions.IsAuthenticated]


class WasteDisposalDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for waste disposal detail
    """
    serializer_class = WasteDisposalSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WasteDisposal.objects.all()