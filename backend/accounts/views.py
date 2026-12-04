from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.core.mail import send_mail
from django.conf import settings
from django.utils.crypto import get_random_string
from .models import User, Area, Notification
from .serializers import (
    UserRegistrationSerializer, UserLoginSerializer, UserProfileSerializer,
    UserUpdateSerializer, PasswordChangeSerializer, AreaSerializer,
    NotificationSerializer, NotificationUpdateSerializer
)


class UserRegistrationView(generics.CreateAPIView):
    """
    View for user registration.
    IMPORTANT: Only clients can self-register through this endpoint.
    Employees and admins must be created by administrators via /api/employees/admin/create/
    """
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    
    def create(self, request, *args, **kwargs):
        # Enforce client-only registration for public endpoint
        # This prevents unauthorized employee/admin account creation
        if request.data.get('user_type') not in [None, 'client']:
            return Response(
                {'error': 'Only client accounts can be created through public registration. Employees and admins must be created by administrators.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Force user_type to 'client' for security
        request.data['user_type'] = 'client'
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Auto-verify clients in development (skip email verification for demo)
        # In production, uncomment email verification below
        user.is_verified = True
        user.save()
        
        # Generate verification token (for future email verification)
        verification_token = get_random_string(32)
        user.verification_token = verification_token
        user.save()
        
        # Send verification email (commented for development)
        # In production, enable this to require email verification
        try:
            send_mail(
                'Verify Your Account',
                f'Please click the link to verify your account: {settings.FRONTEND_URL}/verify/{verification_token}',
                settings.EMAIL_HOST_USER,
                [user.email],
                fail_silently=True,  # Set to True to avoid errors if email not configured
            )
        except Exception as e:
            print(f"Email sending failed: {e}")
        
        return Response({
            'message': 'User created successfully. Please check your email for verification.',
            'user_id': user.id
        }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def user_login(request):
    """
    View for user login
    """
    serializer = UserLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data['user']
        
        # Skip email verification for development
        # if not user.is_verified:
        #     return Response({
        #         'error': 'Please verify your email before logging in.'
        #     }, status=status.HTTP_400_BAD_REQUEST)
        
        refresh = RefreshToken.for_user(user)
        user_data = UserProfileSerializer(user).data
        # Ensure user_type is included in response
        if 'user_type' not in user_data or not user_data['user_type']:
            user_data['user_type'] = user.user_type
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': user_data
        })
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def verify_email(request, token):
    """
    View for email verification
    """
    try:
        user = User.objects.get(verification_token=token)
        user.is_verified = True
        user.verification_token = None
        user.save()
        return Response({'message': 'Email verified successfully'})
    except User.DoesNotExist:
        return Response({'error': 'Invalid verification token'}, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    View for user profile
    """
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user
    
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        data = serializer.data
        # Ensure user_type is always included (fallback to instance value)
        if 'user_type' not in data or not data.get('user_type'):
            data['user_type'] = instance.user_type
        return Response(data)


class UserUpdateView(generics.UpdateAPIView):
    """
    View for updating user profile
    """
    serializer_class = UserUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def change_password(request):
    """
    View for changing password
    """
    serializer = PasswordChangeSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password changed successfully'})
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AreaListView(generics.ListAPIView):
    """
    View for listing areas
    """
    queryset = Area.objects.all()
    serializer_class = AreaSerializer
    permission_classes = [permissions.IsAuthenticated]


class NotificationListView(generics.ListAPIView):
    """
    View for listing user notifications
    """
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def mark_notification_read(request, notification_id):
    """
    View for marking notification as read
    """
    try:
        notification = Notification.objects.get(id=notification_id, user=request.user)
        serializer = NotificationUpdateSerializer(notification, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def mark_all_notifications_read(request):
    """
    View for marking all notifications as read
    """
    Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({'message': 'All notifications marked as read'})


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def user_dashboard(request):
    """
    View for user dashboard data
    """
    user = request.user
    
    # Get unread notifications count
    unread_notifications = Notification.objects.filter(user=user, is_read=False).count()
    
    # Get user-specific data based on user type
    dashboard_data = {
        'user': UserProfileSerializer(user).data,
        'unread_notifications': unread_notifications,
    }
    
    if user.user_type == 'client':
        from clients.models import Client, WasteBag, PickupRequest
        try:
            client = Client.objects.get(user=user)
            dashboard_data.update({
                'plastic_bags_received': client.plastic_bags_received,
                'total_waste_bags': WasteBag.objects.filter(client=client).count(),
                'pending_pickup_requests': PickupRequest.objects.filter(client=client, status='pending').count(),
            })
        except Client.DoesNotExist:
            pass
    
    elif user.user_type == 'employee':
        from employees.models import Employee, Attendance, LeaveRequest
        try:
            employee = Employee.objects.get(user=user)
            dashboard_data.update({
                'employee_type': employee.get_employee_type_display(),
                'area': employee.area.name,
                'pending_leave_requests': LeaveRequest.objects.filter(employee=employee, status='pending').count(),
            })
        except Employee.DoesNotExist:
            pass
    
    return Response(dashboard_data)