from datetime import timedelta

from django.db.models import Avg, Count, Sum
from django.db.models.functions import TruncDay, TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from clients.models import Client, PickupRequest
from clients.serializers import PickupRequestSerializer
from ecommerce.models import Product
from .models import Attendance, CollectionRecord, Employee, LeaveRequest, Shift, SortingRecord
from .serializers import (
    AttendanceSerializer,
    AdminEmployeeUpdateSerializer,
    CollectionRecordSerializer,
    EmployeeProfileSerializer,
    EmployeeUpdateSerializer,
    LeaveRequestSerializer,
    ShiftSerializer,
    SortingRecordSerializer,
)
from waste.models import (
    BiogasProduction,
    FertilizerProduction,
    WasteInventory,
    WasteProcessing,
)


class EmployeeProfileView(generics.RetrieveAPIView):
    """
    View for employee profile
    """
    serializer_class = EmployeeProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return get_object_or_404(Employee, user=self.request.user)


class EmployeeUpdateView(generics.UpdateAPIView):
    """
    View for updating employee profile
    """
    serializer_class = EmployeeUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return get_object_or_404(Employee, user=self.request.user)


class ShiftListView(generics.ListAPIView):
    """
    View for listing employee shifts
    """
    serializer_class = ShiftSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return Shift.objects.filter(employee=employee)


class ShiftDetailView(generics.RetrieveAPIView):
    """
    View for shift detail
    """
    serializer_class = ShiftSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return Shift.objects.filter(employee=employee)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def complete_shift(request, pk):
    """
    View for completing a shift
    """
    employee = get_object_or_404(Employee, user=request.user)
    shift = get_object_or_404(Shift, pk=pk, employee=employee)
    
    if not shift.is_completed:
        shift.is_completed = True
        shift.save()
        return Response({'message': 'Shift completed successfully'})
    else:
        return Response({'error': 'Shift already completed'}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def complete_pickup_request(request, pickup_id):
    """
    Collector endpoint to mark a pickup request as completed and register collection details.
    """
    employee = get_object_or_404(Employee, user=request.user)
    if employee.employee_type != 'collector':
        return Response({'error': 'Only collectors can complete pickup requests'}, status=status.HTTP_403_FORBIDDEN)

    pickup = get_object_or_404(
        PickupRequest,
        pk=pickup_id,
        client__area=employee.area,
    )

    if pickup.status not in ['pending', 'scheduled', 'in_progress']:
        return Response({'error': 'This pickup request cannot be completed.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        biodegradable_bags = int(request.data.get('biodegradable_bags', 0) or 0)
        non_biodegradable_bags = int(request.data.get('non_biodegradable_bags', 0) or 0)
    except (TypeError, ValueError):
        return Response({'error': 'Invalid bag counts provided.'}, status=status.HTTP_400_BAD_REQUEST)

    total_bags_input = request.data.get('total_bags')
    if total_bags_input not in [None, '']:
        try:
            total_bags = int(total_bags_input)
        except (TypeError, ValueError):
            return Response({'error': 'Invalid total bag count provided.'}, status=status.HTTP_400_BAD_REQUEST)
    else:
        total_bags = biodegradable_bags + non_biodegradable_bags

    if total_bags <= 0:
        return Response({'error': 'At least one bag must be collected.'}, status=status.HTTP_400_BAD_REQUEST)

    # Ensure breakdown does not exceed total
    if biodegradable_bags + non_biodegradable_bags == 0:
        # Collector only provided total count; leave breakdown at zero for sorter
        pass
    elif biodegradable_bags + non_biodegradable_bags > total_bags:
        return Response({'error': 'Breakdown of bags cannot exceed total bags collected.'}, status=status.HTTP_400_BAD_REQUEST)

    notes = request.data.get('notes', '')

    collection = CollectionRecord.objects.create(
        collector=employee,
        client=pickup.client,
        pickup_request=pickup,
        collection_date=timezone.now(),
        biodegradable_bags=biodegradable_bags,
        non_biodegradable_bags=non_biodegradable_bags,
        total_bags=total_bags,
        notes=notes,
    )

    pickup.status = 'completed'
    if notes:
        pickup.notes = (pickup.notes or '') + f"\nCollector notes: {notes}"
    pickup.save()

    return Response(
        {
            'message': 'Pickup request completed successfully',
            'pickup': PickupRequestSerializer(pickup).data,
            'collection_record': CollectionRecordSerializer(collection).data,
        },
        status=status.HTTP_200_OK,
    )


class AttendanceListView(generics.ListAPIView):
    """
    View for listing employee attendance
    """
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return Attendance.objects.filter(employee=employee)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def check_in(request):
    """
    View for employee check-in
    """
    employee = get_object_or_404(Employee, user=request.user)
    today = timezone.now().date()
    
    # Check if already checked in today
    attendance, created = Attendance.objects.get_or_create(
        employee=employee,
        date=today,
        defaults={'check_in': timezone.now(), 'is_present': True}
    )
    
    if not created and attendance.check_in:
        return Response({'error': 'Already checked in today'}, status=status.HTTP_400_BAD_REQUEST)
    
    if created:
        attendance.check_in = timezone.now()
        attendance.is_present = True
        attendance.save()
    
    return Response({'message': 'Checked in successfully'})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def check_out(request):
    """
    View for employee check-out
    """
    employee = get_object_or_404(Employee, user=request.user)
    today = timezone.now().date()
    
    try:
        attendance = Attendance.objects.get(employee=employee, date=today)
        if attendance.check_out:
            return Response({'error': 'Already checked out today'}, status=status.HTTP_400_BAD_REQUEST)
        
        attendance.check_out = timezone.now()
        if attendance.check_in:
            hours_worked = (attendance.check_out - attendance.check_in).total_seconds() / 3600
            attendance.hours_worked = hours_worked
        attendance.save()
        
        return Response({'message': 'Checked out successfully'})
    except Attendance.DoesNotExist:
        return Response({'error': 'Please check in first'}, status=status.HTTP_400_BAD_REQUEST)


class LeaveRequestListView(generics.ListAPIView):
    """
    View for listing leave requests
    """
    serializer_class = LeaveRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return LeaveRequest.objects.filter(employee=employee)


class LeaveRequestCreateView(generics.CreateAPIView):
    """
    View for creating leave requests
    """
    serializer_class = LeaveRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        employee = get_object_or_404(Employee, user=self.request.user)
        serializer.save(employee=employee)


class LeaveRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for leave request detail
    """
    serializer_class = LeaveRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return LeaveRequest.objects.filter(employee=employee)


class CollectionRecordListView(generics.ListAPIView):
    """
    View for listing collection records
    """
    serializer_class = CollectionRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return CollectionRecord.objects.filter(collector=employee)


class CollectionRecordCreateView(generics.CreateAPIView):
    """
    View for creating collection records
    """
    serializer_class = CollectionRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        employee = get_object_or_404(Employee, user=self.request.user)
        serializer.save(collector=employee)


class CollectionRecordDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for collection record detail
    """
    serializer_class = CollectionRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return CollectionRecord.objects.filter(collector=employee)


class SortingRecordListView(generics.ListAPIView):
    """
    View for listing sorting records
    """
    serializer_class = SortingRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return SortingRecord.objects.filter(sorter=employee)


class SortingRecordCreateView(generics.CreateAPIView):
    """
    View for creating sorting records
    """
    serializer_class = SortingRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        employee = get_object_or_404(Employee, user=self.request.user)
        serializer.save(sorter=employee)


class SortingRecordDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for sorting record detail
    """
    serializer_class = SortingRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        employee = get_object_or_404(Employee, user=self.request.user)
        return SortingRecord.objects.filter(sorter=employee)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def employee_dashboard(request):
    """
    View for employee dashboard data
    """
    employee = get_object_or_404(Employee, user=request.user)

    # Get statistics
    total_shifts = Shift.objects.filter(employee=employee).count()
    completed_shifts = Shift.objects.filter(employee=employee, is_completed=True).count()
    pending_leave_requests = LeaveRequest.objects.filter(employee=employee, status='pending').count()

    # Get today's shift
    today = timezone.now().date()
    week_start = today - timedelta(days=6)
    year_start = today.replace(month=1, day=1)
    today_shift = Shift.objects.filter(employee=employee, date=today).first()

    # Get recent attendance
    recent_attendance = Attendance.objects.filter(employee=employee).order_by('-date')[:7]

    dashboard_summary = {
        'pending_pickups': [],
        'completed_today': 0,
        'assigned_area': employee.area.name if getattr(employee, 'area', None) else None,
        'collection_records': [],
        'pending_sorting': 0,
        'sorted_today': 0,
        'inventory_by_area': [],
        'waste_by_type': [],
        'total_inventory': 0,
        'processing_records': 0,
        'biogas_production': 0,
        'fertilizer_production': 0,
        'ecommerce_products': [],
    }

    module_payload = {}

    if employee.employee_type == 'collector':
        from clients.serializers import PickupRequestSerializer

        # Upcoming pickups in assigned area
        upcoming_pickups_qs = PickupRequest.objects.filter(
            client__area=employee.area,
            requested_date__gte=today,
            status__in=['pending', 'scheduled', 'in_progress'],
        ).select_related('client__user').order_by('requested_date')[:10]

        # Collection summaries for the employee
        collector_records = CollectionRecord.objects.filter(collector=employee)

        daily_collections_qs = (
            collector_records.filter(collection_date__date__range=(week_start, today))
            .annotate(day=TruncDay('collection_date'))
            .values('day')
            .annotate(
                total_biodegradable=Sum('biodegradable_bags'),
                total_non_biodegradable=Sum('non_biodegradable_bags'),
                total_bags=Sum('total_bags'),
            )
            .order_by('day')
        )
        daily_collections = [
            {
                'date': entry['day'].strftime('%Y-%m-%d'),
                'total_biodegradable': entry['total_biodegradable'] or 0,
                'total_non_biodegradable': entry['total_non_biodegradable'] or 0,
                'total_bags': entry['total_bags'] or 0,
            }
            for entry in daily_collections_qs
        ]

        monthly_collections_qs = (
            collector_records.filter(collection_date__date__gte=year_start)
            .annotate(month=TruncMonth('collection_date'))
            .values('month')
            .annotate(
                total_biodegradable=Sum('biodegradable_bags'),
                total_non_biodegradable=Sum('non_biodegradable_bags'),
                total_bags=Sum('total_bags'),
            )
            .order_by('month')
        )
        monthly_collections = [
            {
                'month': entry['month'].strftime('%Y-%m'),
                'total_biodegradable': entry['total_biodegradable'] or 0,
                'total_non_biodegradable': entry['total_non_biodegradable'] or 0,
                'total_bags': entry['total_bags'] or 0,
            }
            for entry in monthly_collections_qs
        ]

        recent_collections = collector_records.select_related('client__user').order_by('-collection_date')[:5]

        area_clients = Client.objects.filter(area=employee.area).count()

        collector_completed_today = collector_records.filter(collection_date__date=today).count()
        serialized_upcoming = PickupRequestSerializer(upcoming_pickups_qs, many=True).data

        module_payload['collector'] = {
            'assigned_clients': area_clients,
            'upcoming_pickups': serialized_upcoming,
            'collection_summary': {
                'daily': daily_collections,
                'monthly': monthly_collections,
            },
            'recent_collections': CollectionRecordSerializer(recent_collections, many=True).data,
            'completed_today': collector_completed_today,
            'assigned_area': employee.area.name if employee.area else None,
            'pending_pickups': serialized_upcoming,
        }

        dashboard_summary.update({
            'pending_pickups': serialized_upcoming,
            'completed_today': collector_completed_today,
            'assigned_area': employee.area.name if employee.area else None,
        })

    elif employee.employee_type == 'sorter':

        # Sorting records for employee
        sorter_records = SortingRecord.objects.filter(sorter=employee)

        daily_sorting_qs = (
            sorter_records.filter(sorting_date__date__range=(week_start, today))
            .annotate(day=TruncDay('sorting_date'))
            .values('day')
            .annotate(
                biodegradable=Sum('biodegradable_processed'),
                non_biodegradable=Sum('non_biodegradable_processed'),
            )
            .order_by('day')
        )
        daily_sorting = [
            {
                'date': entry['day'].strftime('%Y-%m-%d'),
                'biodegradable': entry['biodegradable'] or 0,
                'non_biodegradable': entry['non_biodegradable'] or 0,
            }
            for entry in daily_sorting_qs
        ]

        # Show all pending collections (unsorted) across areas so sorters can pick up work
        pending_collections = CollectionRecord.objects.filter(
            sorting_records__isnull=True,
        ).order_by('-collection_date')[:20]

        module_payload['sorter'] = {
            'pending_collections': CollectionRecordSerializer(pending_collections, many=True).data,
            'daily_summary': daily_sorting,
            'recent_sorting_records': SortingRecordSerializer(
                sorter_records.order_by('-sorting_date')[:5],
                many=True,
            ).data,
            'pending_count': pending_collections.count(),
            'sorted_today': SortingRecord.objects.filter(sorter=employee, sorting_date__date=today).count(),
        }

        dashboard_summary.update({
            'collection_records': module_payload['sorter']['pending_collections'],
            'pending_sorting': len(module_payload['sorter']['pending_collections']),
            'sorted_today': module_payload['sorter']['sorted_today'],
        })

    elif employee.employee_type == 'lister':
        # Aggregate waste bags by area and date for reporting
        waste_by_area_qs = (
            CollectionRecord.objects.filter(collection_date__date__range=(week_start, today))
            .values('client__area__name')
            .annotate(
                total_biodegradable=Sum('biodegradable_bags'),
                total_non_biodegradable=Sum('non_biodegradable_bags'),
                total_bags=Sum('total_bags'),
            )
            .order_by('-total_bags')
        )
        waste_by_area = [
            {
                'area': entry['client__area__name'],
                'total_biodegradable': entry['total_biodegradable'] or 0,
                'total_non_biodegradable': entry['total_non_biodegradable'] or 0,
                'total_bags': entry['total_bags'] or 0,
            }
            for entry in waste_by_area_qs
        ]

        daily_overview_qs = (
            CollectionRecord.objects.filter(collection_date__date__range=(week_start, today))
            .annotate(day=TruncDay('collection_date'))
            .values('day')
            .annotate(total_bags=Sum('total_bags'))
            .order_by('day')
        )
        daily_overview = [
            {'date': entry['day'].strftime('%Y-%m-%d'), 'total_bags': entry['total_bags'] or 0}
            for entry in daily_overview_qs
        ]

        recent_sorted = SortingRecord.objects.select_related(
            'collection_record__client__user',
            'collection_record__client__area',
            'collection_record__collector__user',
        ).order_by('-sorting_date')[:5]

        pending_sorted_records = SortingRecord.objects.filter(
            sorting_date__date__gte=week_start,
        ).select_related(
            'collection_record__client__area',
            'collection_record__collector__user',
        ).order_by('-sorting_date')[:10]

        module_payload['lister'] = {
            'waste_by_area': waste_by_area,
            'daily_overview': daily_overview,
            'recent_collections': SortingRecordSerializer(
                recent_sorted,
                many=True,
            ).data,
            'pending_sorted_records': SortingRecordSerializer(
                pending_sorted_records,
                many=True,
            ).data,
        }

        # Build inventory summaries for the lister's area
        inventory_qs = WasteInventory.objects.filter(area=employee.area).select_related('area', 'waste_type')
        biodegradable_total = sum(inv.current_stock for inv in inventory_qs if inv.waste_type.is_biodegradable)
        non_biodegradable_total = sum(inv.current_stock for inv in inventory_qs if not inv.waste_type.is_biodegradable)
        inventory_by_area = [{
            'area': employee.area.name if employee.area else 'N/A',
            'biodegradable': float(biodegradable_total),
            'non_biodegradable': float(non_biodegradable_total),
        }] if inventory_qs.exists() else []
        waste_by_type = [
            {'name': inv.waste_type.name, 'value': float(inv.current_stock)}
            for inv in inventory_qs
        ]
        processing_records = WasteProcessing.objects.filter(area=employee.area).count()

        module_payload['lister']['inventory_by_area'] = inventory_by_area
        module_payload['lister']['waste_by_type'] = waste_by_type
        module_payload['lister']['total_inventory'] = float(biodegradable_total + non_biodegradable_total)
        module_payload['lister']['processing_records'] = processing_records

        dashboard_summary.update({
            'inventory_by_area': inventory_by_area,
            'waste_by_type': waste_by_type,
            'total_inventory': float(biodegradable_total + non_biodegradable_total),
            'processing_records': processing_records,
        })

    elif employee.employee_type == 'monitor':
        biogas_qs = (
            BiogasProduction.objects.filter(production_date__gte=week_start)
            .values('area__name')
            .annotate(
                total_volume=Sum('biogas_volume'),
                avg_methane=Avg('methane_percentage'),
            )
            .order_by('-total_volume')
        )
        biogas_summary = [
            {
                'area': entry['area__name'],
                'total_volume': float(entry['total_volume'] or 0),
                'avg_methane': float(entry['avg_methane'] or 0),
            }
            for entry in biogas_qs
        ]

        fertilizer_qs = (
            FertilizerProduction.objects.filter(production_date__gte=week_start)
            .values('area__name', 'fertilizer_type')
            .annotate(total_quantity=Sum('quantity_produced'))
            .order_by('-total_quantity')
        )
        fertilizer_summary = [
            {
                'area': entry['area__name'],
                'fertilizer_type': entry['fertilizer_type'],
                'total_quantity': float(entry['total_quantity'] or 0),
            }
            for entry in fertilizer_qs
        ]

        waste_processing_qs = (
            WasteProcessing.objects.filter(processing_date__date__range=(week_start, today))
            .values('processing_type')
            .annotate(total_quantity=Sum('quantity_processed'))
            .order_by('-total_quantity')
        )
        waste_processing = [
            {
                'processing_type': entry['processing_type'],
                'total_quantity': float(entry['total_quantity'] or 0),
            }
            for entry in waste_processing_qs
        ]

        module_payload['monitor'] = {
            'biogas_summary': biogas_summary,
            'fertilizer_summary': fertilizer_summary,
            'processing_summary': waste_processing,
        }

        biogas_energy_total = BiogasProduction.objects.filter(area=employee.area).aggregate(
            total=Sum('energy_generated')
        )['total'] or 0
        fertilizer_total = FertilizerProduction.objects.filter(area=employee.area).aggregate(
            total=Sum('quantity_produced')
        )['total'] or 0
        ecommerce_products = list(
            Product.objects.values('id', 'name', 'price', 'stock_quantity').order_by('-updated_at')[:5]
        )

        module_payload['monitor']['products'] = ecommerce_products

        dashboard_summary.update({
            'biogas_production': float(biogas_energy_total),
            'fertilizer_production': float(fertilizer_total),
            'ecommerce_products': ecommerce_products,
        })

    dashboard_data = {
        'employee': EmployeeProfileSerializer(employee).data,
        'statistics': {
            'total_shifts': total_shifts,
            'completed_shifts': completed_shifts,
            'pending_leave_requests': pending_leave_requests,
        },
        'today_shift': ShiftSerializer(today_shift).data if today_shift else None,
        'recent_attendance': AttendanceSerializer(recent_attendance, many=True).data,
        'modules': module_payload,
    }
    dashboard_data.update(dashboard_summary)

    return Response(dashboard_data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def admin_create_employee(request):
    """
    Admin-only endpoint to create new employees with any role.
    This ensures only admins can register employees, maintaining proper access control.
    """
    # Verify user is admin
    if request.user.user_type != 'admin':
        return Response(
            {'error': 'Only administrators can create employees.'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    from accounts.models import User, Area
    from accounts.serializers import UserRegistrationSerializer
    from django.utils.crypto import get_random_string
    
    # Extract employee-specific data
    employee_type = request.data.get('employee_type')
    area_id = request.data.get('area_id')
    employee_id = request.data.get('employee_id')
    hire_date = request.data.get('hire_date')
    salary = request.data.get('salary')
    
    # Validate required fields
    if not employee_type or employee_type not in ['collector', 'sorter', 'lister', 'monitor']:
        return Response(
            {'error': 'Valid employee_type is required (collector, sorter, lister, monitor).'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not area_id:
        return Response(
            {'error': 'area_id is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        area = Area.objects.get(pk=area_id)
    except Area.DoesNotExist:
        return Response(
            {'error': 'Invalid area_id.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create user account first
    user_data = {
        'username': request.data.get('username'),
        'email': request.data.get('email'),
        'first_name': request.data.get('first_name'),
        'last_name': request.data.get('last_name'),
        'phone_number': request.data.get('phone_number'),
        'user_type': 'employee',
        'password': request.data.get('password'),
        'password_confirm': request.data.get('password_confirm'),
    }
    
    user_serializer = UserRegistrationSerializer(data=user_data)
    if not user_serializer.is_valid():
        return Response(user_serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    user = user_serializer.save()
    user.is_verified = True  # Admin-created accounts are auto-verified
    user.save()
    
    # Generate employee_id if not provided
    if not employee_id:
        employee_id = f"{employee_type[:3].upper()}-{get_random_string(6, allowed_chars='0123456789')}"
    
    # Create employee profile
    employee = Employee.objects.create(
        user=user,
        employee_type=employee_type,
        employee_id=employee_id,
        area=area,
        hire_date=hire_date or timezone.now().date(),
        salary=salary,
        is_active=True,
    )
    
    return Response(
        {
            'message': 'Employee created successfully.',
            'employee': EmployeeProfileSerializer(employee).data,
        },
        status=status.HTTP_201_CREATED
    )


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def admin_list_employees(request):
    """
    Admin-only endpoint to list all employees with their profile details.
    Helpful for staffing overview in the admin dashboard.
    """
    if request.user.user_type != 'admin':
        return Response({'error': 'Only administrators can view employees.'}, status=status.HTTP_403_FORBIDDEN)

    employees = Employee.objects.select_related('user', 'area').order_by('user__first_name', 'user__last_name')
    return Response(EmployeeProfileSerializer(employees, many=True).data)


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def admin_update_employee(request, pk):
    """
    Admin-only endpoint to tweak employee details (role, area, salary, status).
    """
    if request.user.user_type != 'admin':
        return Response({'error': 'Only administrators can update employees.'}, status=status.HTTP_403_FORBIDDEN)

    employee = get_object_or_404(Employee, pk=pk)
    serializer = AdminEmployeeUpdateSerializer(employee, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(EmployeeProfileSerializer(employee).data)


@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def admin_delete_employee(request, pk):
    """
    Admin-only endpoint to remove an employee (and their linked user account).
    """
    if request.user.user_type != 'admin':
        return Response({'error': 'Only administrators can delete employees.'}, status=status.HTTP_403_FORBIDDEN)

    employee = get_object_or_404(Employee, pk=pk)
    user = employee.user
    employee.delete()
    if user:
        user.delete()
    return Response({'message': 'Employee removed successfully.'})