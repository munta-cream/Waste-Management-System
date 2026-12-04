import random
from datetime import datetime, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Area, User
from clients.models import Client, ClientFeedback, PickupRequest, WasteBag
from employees.models import (
    Attendance,
    CollectionRecord,
    Employee,
    LeaveRequest,
    Shift,
    SortingRecord,
)
from waste.models import BiogasProduction, FertilizerProduction, WasteInventory, WasteProcessing, WasteType
from ecommerce.models import Product, Inventory, ProductSource


class Command(BaseCommand):
    help = "Seed demo data (clients, employees, pickups, waste production) for local testing."

    def handle(self, *args, **options):
        with transaction.atomic():
            self.stdout.write("Seeding demo data...")
            self._seed_areas()
            self._seed_admin()
            clients = self._seed_clients()
            employees = self._seed_employees()
            self._seed_waste_bags(clients)
            self._seed_pickup_requests(clients)
            self._seed_collections_and_sorting(employees, clients)
            self._seed_attendance_and_shifts(employees)
            self._seed_leave_requests(employees)
            self._seed_waste_processing(employees)
            self._seed_waste_inventory(employees)
            self._seed_ecommerce_products(employees)
            self.stdout.write(self.style.SUCCESS("Demo data created."))
            self.stdout.write(self.style.WARNING("Demo login password for all new accounts: DemoPass123!"))

    # --- Helper Methods for Seeding Data -----------------------------------------
    
    def _seed_areas(self):
        """
        Create geographic areas/zones for waste collection.
        These areas are used to assign clients and employees to specific regions.
        """
        area_names = [
            ("Downtown", "Central business district"),
            ("Lakeside", "Residential region near the lake"),
            ("Sunset Park", "Suburban community with mixed housing"),
            ("Riverside", "Growing eco-friendly suburb by the river"),
            ("Greenfield", "Agri-focused outskirts with community farms"),
        ]
        for name, desc in area_names:
            Area.objects.get_or_create(name=name, defaults={'description': desc})

    def _seed_admin(self):
        """
        Create admin user for system management.
        """
        admin_user = self._ensure_user(
            username='admin',
            email='admin@wastemanagement.com',
            user_type='admin',
            phone='+1234567890'
        )
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.save()
        self.stdout.write(f"Admin user created: {admin_user.username}")

    def _ensure_user(self, username, email, user_type, phone):
        """
        Helper to create or update a user account with consistent password.
        This ensures demo accounts always use 'DemoPass123!' for easy testing.
        """
        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                'email': email,
                'user_type': user_type,
                'phone_number': phone,
                'first_name': username.split('_')[0].title(),
                'last_name': username.split('_')[-1].title() if '_' in username else 'User',
                'is_verified': True,
            },
        )
        # Always reset password to demo password for consistency
        if created or not user.check_password('DemoPass123!'):
            user.user_type = user_type
            user.email = email
            user.phone_number = phone
            user.is_verified = True
            user.set_password('DemoPass123!')
            user.save()
        return user

    def _seed_clients(self):
        clients_def = [
            ("client_alice", "alice@example.com", "Downtown"),
            ("client_bob", "bob@example.com", "Lakeside"),
            ("client_charlie", "charlie@example.com", "Sunset Park"),
            ("client_diana", "diana@example.com", "Riverside"),
            ("client_eli", "eli@example.com", "Greenfield"),
            ("client_fiona", "fiona@example.com", "Downtown"),
        ]
        clients = []
        for username, email, area_name in clients_def:
            user = self._ensure_user(username, email, 'client', '+15550000001')
            area = Area.objects.get(name=area_name)
            client, _ = Client.objects.get_or_create(
                user=user,
                defaults={
                    'area': area,
                    'address': f"{area_name} Street 123",
                    'plastic_bags_received': random.randint(10, 25),
                },
            )
            clients.append(client)
        return clients

    def _seed_employees(self):
        employee_defs = [
            ('collector_carlos', 'collector', 'Downtown'),
            ('collector_dina', 'collector', 'Lakeside'),
            ('sorter_sophia', 'sorter', 'Lakeside'),
            ('sorter_sam', 'sorter', 'Downtown'),
            ('lister_liam', 'lister', 'Sunset Park'),
            ('lister_lara', 'lister', 'Riverside'),
            ('monitor_mia', 'monitor', 'Downtown'),
            ('monitor_malik', 'monitor', 'Greenfield'),
        ]
        employees = []
        for username, emp_type, area_name in employee_defs:
            user = self._ensure_user(username, f'{username}@example.com', 'employee', '+15550000002')
            area = Area.objects.get(name=area_name)
            employee, _ = Employee.objects.get_or_create(
                user=user,
                defaults={
                    'employee_type': emp_type,
                    'employee_id': f"{emp_type[:3].upper()}-{random.randint(100, 999)}",
                    'area': area,
                    'hire_date': timezone.now().date() - timedelta(days=365),
                    'salary': 35000,
                    'is_active': True,
                },
            )
            employees.append(employee)
        return employees

    def _seed_waste_bags(self, clients):
        today = timezone.now().date()
        for client in clients:
            existing = WasteBag.objects.filter(client=client).count()
            if existing > 15:
                continue
            for day_offset in range(10):
                date = today - timedelta(days=day_offset)
                # Check if waste bag already exists for this client and date
                if not WasteBag.objects.filter(client=client, date_provided=date).exists():
                    WasteBag.objects.create(
                        client=client,
                        date_provided=date,
                        bag_type=random.choice(['biodegradable', 'non_biodegradable', 'mixed']),
                        quantity=random.randint(1, 4),
                        notes='Auto seeded data',
                    )

    def _seed_pickup_requests(self, clients):
        today = timezone.now().date()
        for client in clients:
            # Create some completed pickup requests for linking to collections
            statuses = ['pending', 'scheduled', 'completed', 'completed', 'completed']
            for idx, status in enumerate(statuses):
                requested_date = today - timedelta(days=idx)  # Past dates for completed ones
                # Check if pickup request already exists
                if not PickupRequest.objects.filter(
                    client=client,
                    requested_date=requested_date,
                    preferred_time='09:00:00'
                ).exists():
                    PickupRequest.objects.create(
                        client=client,
                        requested_date=requested_date,
                        preferred_time='09:00:00',
                        status=status,
                        notes='Seeded pickup request',
                    )
        for client in clients:
            if not ClientFeedback.objects.filter(client=client).exists():
                ClientFeedback.objects.create(
                    client=client,
                    rating=random.randint(3, 5),
                    feedback_text="Great service! Seed data.",
                )

    def _seed_collections_and_sorting(self, employees, clients):
        collectors = [emp for emp in employees if emp.employee_type == 'collector']
        sorters = [emp for emp in employees if emp.employee_type == 'sorter']

        for client in clients:
            collector = next((emp for emp in collectors if emp.area_id == client.area_id), collectors[0] if collectors else None)
            sorter = next((emp for emp in sorters if emp.area_id == client.area_id), sorters[0] if sorters else None)
            if not collector:
                continue

            existing_count = CollectionRecord.objects.filter(client=client, collector=collector).count()
            if existing_count >= 8:
                continue

            pickup_requests = list(
                PickupRequest.objects.filter(client=client, status='completed')[:5]
            )

            for days_back in range(6):
                date = timezone.now() - timedelta(days=days_back, hours=random.randint(1, 6))
                biodegradable = random.randint(1, 4)
                non_biodegradable = random.randint(0, 3)

                if CollectionRecord.objects.filter(
                    collector=collector,
                    client=client,
                    collection_date__date=date.date(),
                ).exists():
                    continue

                pickup_request = pickup_requests[days_back % len(pickup_requests)] if pickup_requests else None

                collection = CollectionRecord.objects.create(
                    collector=collector,
                    client=client,
                    pickup_request=pickup_request,
                    collection_date=date,
                    biodegradable_bags=biodegradable,
                    non_biodegradable_bags=non_biodegradable,
                    total_bags=biodegradable + non_biodegradable,
                    notes='Seeded collection record',
                )

                should_sort_now = sorter and (days_back % 2 == 0)
                if should_sort_now and not SortingRecord.objects.filter(collection_record=collection).exists():
                    SortingRecord.objects.create(
                        sorter=sorter,
                        collection_record=collection,
                        biodegradable_processed=collection.biodegradable_bags,
                        non_biodegradable_processed=collection.non_biodegradable_bags,
                        sorting_date=timezone.now() if days_back == 0 else collection.collection_date + timedelta(hours=2),
                        notes='Seeded sorting record',
                    )

    def _seed_attendance_and_shifts(self, employees):
        today = timezone.now().date()
        for employee in employees:
            for i in range(5):
                shift_date = today - timedelta(days=i)
                if not Shift.objects.filter(employee=employee, date=shift_date).exists():
                    Shift.objects.create(
                        employee=employee,
                        date=shift_date,
                        shift_type=random.choice(['morning', 'afternoon', 'night']),
                        start_time='08:00:00',
                        end_time='16:00:00',
                        is_completed=True,
                    )

                attendance, created = Attendance.objects.get_or_create(
                    employee=employee,
                    date=shift_date,
                    defaults={
                        'check_in': timezone.make_aware(datetime.combine(shift_date, datetime.min.time())) + timedelta(hours=8),
                        'check_out': timezone.make_aware(datetime.combine(shift_date, datetime.min.time())) + timedelta(hours=16),
                        'is_present': True,
                        'hours_worked': 8,
                    },
                )
                if not created:
                    attendance.is_present = True
                    attendance.hours_worked = attendance.hours_worked or 8
                    attendance.save()

    def _seed_leave_requests(self, employees):
        for employee in employees:
            start_date = timezone.now().date() + timedelta(days=3)
            end_date = timezone.now().date() + timedelta(days=5)
            if not LeaveRequest.objects.filter(
                employee=employee,
                start_date=start_date,
                end_date=end_date
            ).exists():
                LeaveRequest.objects.create(
                    employee=employee,
                    start_date=start_date,
                    end_date=end_date,
                    leave_type=random.choice(['vacation', 'sick']),
                    reason='Family event (seed data)',
                    status=random.choice(['pending', 'approved']),
                )

    def _seed_waste_processing(self, employees):
        monitors = [emp for emp in employees if emp.employee_type == 'monitor']
        sorters = [emp for emp in employees if emp.employee_type == 'sorter']

        if not WasteType.objects.exists():
            WasteType.objects.create(name='Organic Waste', is_biodegradable=True)
            WasteType.objects.create(name='Plastic Waste', is_biodegradable=False)

        organic = WasteType.objects.filter(is_biodegradable=True).first()
        plastic = WasteType.objects.filter(is_biodegradable=False).first()

        for sorter in sorters:
            if organic:
                for i in range(3):
                    processing_date = timezone.now() - timedelta(days=i, hours=random.randint(1, 5))
                    if not WasteProcessing.objects.filter(
                        waste_type=organic,
                        processing_type='composting',
                        processing_date__date=processing_date.date(),
                        processed_by=sorter,
                        area=sorter.area,
                    ).exists():
                        WasteProcessing.objects.create(
                            waste_type=organic,
                            processing_type='composting',
                            processing_date=processing_date,
                            processed_by=sorter,
                            area=sorter.area,
                            quantity_processed=random.uniform(60, 140),
                            notes='Seeded composting record',
                        )
            if plastic:
                for i in range(2):
                    processing_date = timezone.now() - timedelta(days=i + 1, hours=random.randint(2, 6))
                    if not WasteProcessing.objects.filter(
                        waste_type=plastic,
                        processing_type='recycling',
                        processing_date__date=processing_date.date(),
                        processed_by=sorter,
                        area=sorter.area,
                    ).exists():
                        WasteProcessing.objects.create(
                            waste_type=plastic,
                            processing_type='recycling',
                            processing_date=processing_date,
                            processed_by=sorter,
                            area=sorter.area,
                            quantity_processed=random.uniform(30, 90),
                            notes='Seeded recycling record',
                        )

        for monitor in monitors:
            area = monitor.area
            for i in range(4):
                production_date = timezone.now().date() - timedelta(days=i)
                BiogasProduction.objects.update_or_create(
                    area=area,
                    production_date=production_date,
                    defaults={
                        'biogas_volume': random.uniform(70, 140),
                        'methane_percentage': random.uniform(55, 70),
                        'energy_generated': random.uniform(150, 260),
                        'recorded_by': monitor,
                        'notes': 'Seeded biogas production',
                    },
                )
                FertilizerProduction.objects.update_or_create(
                    area=area,
                    production_date=production_date,
                    fertilizer_type='compost',
                    defaults={
                        'quantity_produced': random.uniform(40, 90),
                        'quality_grade': random.choice(['A', 'B']),
                        'recorded_by': monitor,
                        'notes': 'Seeded fertilizer production',
                    },
                )

    def _seed_waste_inventory(self, employees):
        """
        Seed WasteInventory so listers have something to manage on first login.
        We attach the stock to each lister's assigned area so their dashboard lights up.
        """
        listers = [emp for emp in employees if emp.employee_type == 'lister']
        waste_types = list(WasteType.objects.all())

        if not listers or not waste_types:
            return

        for lister in listers:
            for waste_type in waste_types:
                WasteInventory.objects.get_or_create(
                    area=lister.area,
                    waste_type=waste_type,
                    defaults={
                        'current_stock': Decimal(str(random.uniform(80, 160))),
                        'updated_by': lister,
                    },
                )

    def _seed_ecommerce_products(self, employees):
        """
        Create e-commerce products from production records.
        This links waste processing outputs (biogas, fertilizer) to sellable products,
        demonstrating the complete waste-to-product-to-sale pipeline.
        
        Flow: Production Records → ProductSource → Product → Inventory → E-commerce Sales
        """
        monitors = [emp for emp in employees if emp.employee_type == 'monitor']
        if not monitors:
            return

        # Get recent production records to link to products
        biogas_records = BiogasProduction.objects.all()[:10]
        fertilizer_records = FertilizerProduction.objects.all()[:10]

        # Create Biogas Product
        if biogas_records.exists():
            biogas_product, _ = Product.objects.get_or_create(
                name='Organic Biogas',
                defaults={
                    'product_type': 'biogas',
                    'description': 'High-quality biogas produced from organic waste. Clean, renewable energy source.',
                    'price': 50.00,
                    'unit': 'm³',
                    'stock_quantity': 0,
                    'is_available': True,
                },
            )
            # Create inventory tracking for the product
            Inventory.objects.get_or_create(
                product=biogas_product,
                defaults={'current_stock': 0, 'reserved_stock': 0, 'minimum_stock': 10},
            )
            # Link production records to product and update inventory
            for record in biogas_records:
                source, created = ProductSource.objects.get_or_create(
                    product=biogas_product,
                    biogas_production=record,
                    defaults={'quantity_used': float(record.biogas_volume)},
                )
                if created:
                    # IMPORTANT: Convert Decimal to Decimal for proper arithmetic
                    # Django DecimalField requires Decimal type, not float, to avoid TypeError
                    inventory = biogas_product.inventory
                    inventory.current_stock = Decimal(str(inventory.current_stock)) + Decimal(str(record.biogas_volume))
                    inventory.save()
                    # Update product stock_quantity for display
                    biogas_product.stock_quantity = float(inventory.current_stock)
                    biogas_product.save()

        # Create Fertilizer Product
        if fertilizer_records.exists():
            fertilizer_product, _ = Product.objects.get_or_create(
                name='Organic Compost Fertilizer',
                defaults={
                    'product_type': 'fertilizer',
                    'description': 'Premium organic compost fertilizer, Grade A quality. Perfect for gardens and farms.',
                    'price': 25.00,
                    'unit': 'kg',
                    'stock_quantity': 0,
                    'is_available': True,
                },
            )
            # Create inventory tracking for the product
            Inventory.objects.get_or_create(
                product=fertilizer_product,
                defaults={'current_stock': 0, 'reserved_stock': 0, 'minimum_stock': 50},
            )
            # Link production records to product and update inventory
            for record in fertilizer_records:
                source, created = ProductSource.objects.get_or_create(
                    product=fertilizer_product,
                    fertilizer_production=record,
                    defaults={'quantity_used': float(record.quantity_produced)},
                )
                if created:
                    # IMPORTANT: Convert Decimal to Decimal for proper arithmetic
                    # Django DecimalField requires Decimal type, not float, to avoid TypeError
                    inventory = fertilizer_product.inventory
                    inventory.current_stock = Decimal(str(inventory.current_stock)) + Decimal(str(record.quantity_produced))
                    inventory.save()
                    # Update product stock_quantity for display
                    fertilizer_product.stock_quantity = float(inventory.current_stock)
                    fertilizer_product.save()

