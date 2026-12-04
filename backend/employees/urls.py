from django.urls import path
from . import views

urlpatterns = [
    # Employee Profile
    path('profile/', views.EmployeeProfileView.as_view(), name='employee-profile'),
    path('profile/update/', views.EmployeeUpdateView.as_view(), name='employee-update'),
    
    # Shifts
    path('shifts/', views.ShiftListView.as_view(), name='shift-list'),
    path('shifts/<int:pk>/', views.ShiftDetailView.as_view(), name='shift-detail'),
    path('shifts/<int:pk>/complete/', views.complete_shift, name='complete-shift'),
    
    # Attendance
    path('attendance/', views.AttendanceListView.as_view(), name='attendance-list'),
    path('attendance/check-in/', views.check_in, name='check-in'),
    path('attendance/check-out/', views.check_out, name='check-out'),
    
    # Leave Requests
    path('leave-requests/', views.LeaveRequestListView.as_view(), name='leave-request-list'),
    path('leave-requests/create/', views.LeaveRequestCreateView.as_view(), name='leave-request-create'),
    path('leave-requests/<int:pk>/', views.LeaveRequestDetailView.as_view(), name='leave-request-detail'),
    
    # Collection Records (for collectors)
    path('collection-records/', views.CollectionRecordListView.as_view(), name='collection-record-list'),
    path('collection-records/create/', views.CollectionRecordCreateView.as_view(), name='collection-record-create'),
    path('collection-records/<int:pk>/', views.CollectionRecordDetailView.as_view(), name='collection-record-detail'),
    
    # Sorting Records (for sorters)
    path('sorting-records/', views.SortingRecordListView.as_view(), name='sorting-record-list'),
    path('sorting-records/create/', views.SortingRecordCreateView.as_view(), name='sorting-record-create'),
    path('sorting-records/<int:pk>/', views.SortingRecordDetailView.as_view(), name='sorting-record-detail'),

    # Collector pickup completion
    path('pickup-requests/<int:pickup_id>/complete/', views.complete_pickup_request, name='pickup-complete'),
    
    # Dashboard
    path('dashboard/', views.employee_dashboard, name='employee-dashboard'),
    
    # Admin-only: Create employee (only admins can register employees)
    path('admin/create/', views.admin_create_employee, name='admin-create-employee'),
    path('admin/employees/', views.admin_list_employees, name='admin-employees'),
    path('admin/employees/<int:pk>/', views.admin_update_employee, name='admin-employee-update'),
    path('admin/employees/<int:pk>/delete/', views.admin_delete_employee, name='admin-employee-delete'),
]
