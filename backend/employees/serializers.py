from rest_framework import serializers
from .models import Employee, Shift, Attendance, LeaveRequest, CollectionRecord, SortingRecord


class EmployeeProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for employee profile
    """
    user = serializers.SerializerMethodField()
    area_name = serializers.CharField(source='area.name', read_only=True)
    
    class Meta:
        model = Employee
        fields = '__all__'
    
    def get_user(self, obj):
        return {
            'id': obj.user.id,
            'username': obj.user.username,
            'email': obj.user.email,
            'first_name': obj.user.first_name,
            'last_name': obj.user.last_name,
            'phone_number': obj.user.phone_number,
        }


class EmployeeUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating employee profile
    """
    class Meta:
        model = Employee
        fields = ['area']


class ShiftSerializer(serializers.ModelSerializer):
    """
    Serializer for shifts
    """
    class Meta:
        model = Shift
        fields = '__all__'


class AttendanceSerializer(serializers.ModelSerializer):
    """
    Serializer for attendance
    """
    class Meta:
        model = Attendance
        fields = '__all__'


class LeaveRequestSerializer(serializers.ModelSerializer):
    """
    Serializer for leave requests
    """
    class Meta:
        model = LeaveRequest
        fields = '__all__'
        read_only_fields = ('employee', 'requested_at')


class CollectionRecordSerializer(serializers.ModelSerializer):
    """
    Serializer for collection records
    """
    client_name = serializers.SerializerMethodField()
    collector_name = serializers.SerializerMethodField()
    area_name = serializers.SerializerMethodField()

    class Meta:
        model = CollectionRecord
        fields = '__all__'
        read_only_fields = ('collector', 'created_at')

    def get_client_name(self, obj):
        full_name = obj.client.user.get_full_name()
        return full_name or obj.client.user.username

    def get_collector_name(self, obj):
        full_name = obj.collector.user.get_full_name()
        return full_name or obj.collector.user.username

    def get_area_name(self, obj):
        return obj.client.area.name if obj.client and obj.client.area else None


class SortingRecordSerializer(serializers.ModelSerializer):
    """
    Serializer for sorting records
    """
    collection_client = serializers.SerializerMethodField()
    collection_date = serializers.DateTimeField(source='collection_record.collection_date', read_only=True)
    area_name = serializers.SerializerMethodField()
    collector_name = serializers.SerializerMethodField()
    waste_type = serializers.SerializerMethodField()
    collection_area_id = serializers.SerializerMethodField()
    collection_area_name = serializers.SerializerMethodField()
    processed_material = serializers.SerializerMethodField()

    class Meta:
        model = SortingRecord
        fields = [
            'id',
            'sorter',
            'collection_record',
            'biodegradable_processed',
            'non_biodegradable_processed',
            'sorting_date',
            'notes',
            'created_at',
            'collection_client',
            'collection_date',
            'area_name',
            'collector_name',
            'waste_type',
            'collection_area_id',
            'collection_area_name',
            'processed_material',
        ]
        read_only_fields = ('sorter', 'created_at')

    def get_collection_client(self, obj):
        full_name = obj.collection_record.client.user.get_full_name()
        return full_name or obj.collection_record.client.user.username

    def get_area_name(self, obj):
        return obj.collection_record.client.area.name if obj.collection_record.client.area else None

    def get_collector_name(self, obj):
        full_name = obj.collection_record.collector.user.get_full_name()
        return full_name or obj.collection_record.collector.user.username

    def get_waste_type(self, obj):
        """
        There is no direct FK from CollectionRecord → WasteType, so we infer a friendly
        label based on the sorted bag mix. This keeps the UI helpful without adding
        unnecessary queries that would otherwise explode with FieldErrors.
        """
        bio = obj.biodegradable_processed or 0
        non_bio = obj.non_biodegradable_processed or 0
        if bio and non_bio:
            return 'Mixed'
        if bio:
            return 'Biodegradable'
        if non_bio:
            return 'Non-biodegradable'
        return 'Unspecified'

    def get_collection_area_id(self, obj):
        area = getattr(obj.collection_record.client, 'area', None)
        return area.id if area else None

    def get_collection_area_name(self, obj):
        area = getattr(obj.collection_record.client, 'area', None)
        return area.name if area else None

    def get_processed_material(self, obj):
        bio = obj.biodegradable_processed or 0
        non_bio = obj.non_biodegradable_processed or 0
        if bio and not non_bio:
            return 'biodegradable'
        if non_bio and not bio:
            return 'non_biodegradable'
        if bio and non_bio:
            return 'mixed'
        return 'unspecified'


class AdminEmployeeUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer used by admins to tweak employee metadata (role, area, salary, status).
    """

    class Meta:
        model = Employee
        fields = ['employee_type', 'area', 'salary', 'is_active']
