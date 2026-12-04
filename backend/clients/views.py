from datetime import timedelta

from django.db.models import Count, Sum
from django.db.models.functions import TruncDay, TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import Client, ClientFeedback, PickupRequest, WasteBag
from .serializers import (
    ClientProfileSerializer,
    ClientUpdateSerializer,
    ClientFeedbackSerializer,
    PickupRequestSerializer,
    WasteBagSerializer,
)


class ClientProfileView(generics.RetrieveAPIView):
    """
    View for client profile
    """
    serializer_class = ClientProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return get_object_or_404(Client, user=self.request.user)


class ClientUpdateView(generics.UpdateAPIView):
    """
    View for updating client profile
    """
    serializer_class = ClientUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return get_object_or_404(Client, user=self.request.user)


class WasteBagListView(generics.ListAPIView):
    """
    View for listing waste bags
    """
    serializer_class = WasteBagSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        client = get_object_or_404(Client, user=self.request.user)
        return WasteBag.objects.filter(client=client)


class WasteBagCreateView(generics.CreateAPIView):
    """
    View for creating waste bags
    """
    serializer_class = WasteBagSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        client = get_object_or_404(Client, user=self.request.user)
        serializer.save(client=client)


class WasteBagDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for waste bag detail
    """
    serializer_class = WasteBagSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        client = get_object_or_404(Client, user=self.request.user)
        return WasteBag.objects.filter(client=client)


class PickupRequestListView(generics.ListAPIView):
    """
    View for listing pickup requests
    """
    serializer_class = PickupRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        client = get_object_or_404(Client, user=self.request.user)
        return PickupRequest.objects.filter(client=client)


class PickupRequestCreateView(generics.CreateAPIView):
    """
    View for creating pickup requests
    """
    serializer_class = PickupRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        client = get_object_or_404(Client, user=self.request.user)
        serializer.save(client=client)


class PickupRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for pickup request detail
    """
    serializer_class = PickupRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        client = get_object_or_404(Client, user=self.request.user)
        return PickupRequest.objects.filter(client=client)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def cancel_pickup_request(request, pk):
    """
    View for canceling pickup request
    """
    client = get_object_or_404(Client, user=request.user)
    pickup_request = get_object_or_404(PickupRequest, pk=pk, client=client)
    
    if pickup_request.status in ['pending', 'scheduled']:
        pickup_request.status = 'cancelled'
        pickup_request.save()
        return Response({'message': 'Pickup request cancelled successfully'})
    else:
        return Response({'error': 'Cannot cancel this pickup request'}, status=status.HTTP_400_BAD_REQUEST)


class ClientFeedbackListView(generics.ListAPIView):
    """
    View for listing client feedback
    """
    serializer_class = ClientFeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        client = get_object_or_404(Client, user=self.request.user)
        return ClientFeedback.objects.filter(client=client)


class ClientFeedbackCreateView(generics.CreateAPIView):
    """
    View for creating client feedback
    """
    serializer_class = ClientFeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        client = get_object_or_404(Client, user=self.request.user)
        serializer.save(client=client)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def client_dashboard(request):
    """
    View for client dashboard data
    """
    client = get_object_or_404(Client, user=request.user)

    # Get statistics
    total_waste_bags = WasteBag.objects.filter(client=client).count()
    pending_pickup_requests = PickupRequest.objects.filter(client=client, status='pending').count()
    completed_pickup_requests = PickupRequest.objects.filter(client=client, status='completed').count()

    today = timezone.now().date()
    daily_start = today - timedelta(days=6)

    # Daily waste bags (quantity and count) for last 7 days
    daily_waste_bags_qs = (
        WasteBag.objects.filter(client=client, date_provided__range=(daily_start, today))
        .annotate(day=TruncDay('date_provided'))
        .values('day')
        .annotate(
            total_quantity=Sum('quantity'),
            bags_count=Count('id'),
        )
        .order_by('day')
    )
    daily_waste_bags = [
        {
            'date': entry['day'].strftime('%Y-%m-%d'),
            'total_quantity': entry['total_quantity'] or 0,
            'bags_count': entry['bags_count'] or 0,
        }
        for entry in daily_waste_bags_qs
    ]

    # Monthly waste bags for current year
    year_start = today.replace(month=1, day=1)
    monthly_waste_bags_qs = (
        WasteBag.objects.filter(client=client, date_provided__gte=year_start)
        .annotate(month=TruncMonth('date_provided'))
        .values('month')
        .annotate(
            total_quantity=Sum('quantity'),
            bags_count=Count('id'),
        )
        .order_by('month')
    )
    monthly_waste_bags = [
        {
            'month': entry['month'].strftime('%Y-%m'),
            'total_quantity': entry['total_quantity'] or 0,
            'bags_count': entry['bags_count'] or 0,
        }
        for entry in monthly_waste_bags_qs
    ]

    # Pickup requests daily aggregate for last 7 days
    daily_pickups_qs = (
        PickupRequest.objects.filter(client=client, requested_date__range=(daily_start, today))
        .annotate(day=TruncDay('requested_date'))
        .values('day', 'status')
        .annotate(total=Count('id'))
        .order_by('day')
    )
    daily_pickups = {}
    for entry in daily_pickups_qs:
        key = entry['day'].strftime('%Y-%m-%d')
        daily_pickups.setdefault(key, {'date': key, 'total': 0, 'status_breakdown': {}})
        daily_pickups[key]['total'] += entry['total']
        daily_pickups[key]['status_breakdown'][entry['status']] = entry['total']
    pickup_daily_list = list(daily_pickups.values())

    # Upcoming and recent pickups
    upcoming_pickups = PickupRequest.objects.filter(
        client=client,
        requested_date__gte=today,
    ).order_by('requested_date')[:5]

    recent_completed_pickups = PickupRequest.objects.filter(
        client=client,
        status='completed',
    ).order_by('-requested_date')[:5]

    # Get recent waste bags
    recent_waste_bags = WasteBag.objects.filter(client=client).order_by('-date_provided')[:5]

    # Get recent pickup requests
    recent_pickup_requests = PickupRequest.objects.filter(client=client).order_by('-created_at')[:5]

    dashboard_data = {
        'client': ClientProfileSerializer(client).data,
        'statistics': {
            'plastic_bags_received': client.plastic_bags_received,
            'total_waste_bags': total_waste_bags,
            'pending_pickup_requests': pending_pickup_requests,
            'completed_pickup_requests': completed_pickup_requests,
        },
        'waste_bags_overview': {
            'daily': daily_waste_bags,
            'monthly': monthly_waste_bags,
        },
        'pickup_requests_overview': {
            'daily': pickup_daily_list,
            'upcoming': PickupRequestSerializer(upcoming_pickups, many=True).data,
            'recent_completed': PickupRequestSerializer(recent_completed_pickups, many=True).data,
        },
        'recent_waste_bags': WasteBagSerializer(recent_waste_bags, many=True).data,
        'recent_pickup_requests': PickupRequestSerializer(recent_pickup_requests, many=True).data,
    }

    return Response(dashboard_data)