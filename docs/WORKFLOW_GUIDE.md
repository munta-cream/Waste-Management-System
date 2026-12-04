# Waste Management System - Complete Workflow Guide

## 📋 Overview
This document explains the complete workflow of the waste management system from client registration to e-commerce product sales.

---

## 🔄 Complete System Workflow

### **Phase 1: Client Registration & Waste Tracking**

#### Step 1.1: Client Registration
- **Who**: New clients
- **Action**: Register account via `/api/auth/register/`
- **Result**: Account created, receives plastic bags (`plastic_bags_received` field)
- **Status**: Account pending email verification (can be bypassed in dev)

#### Step 1.2: Client Records Waste Bags
- **Who**: Clients
- **Action**: Add waste bags via `/api/clients/waste-bags/create/`
- **Purpose**: Track how many bags they've filled and when
- **Data Stored**: 
  - `WasteBag` model: bag_type (biodegradable/non-biodegradable/mixed), quantity, date_provided
- **Why This Step?**: 
  - Clients track their waste contribution BEFORE pickup
  - Helps clients monitor their daily/monthly waste output
  - Provides historical data for analytics

#### Step 1.3: Client Creates Pickup Request
- **Who**: Clients
- **Action**: Schedule pickup via `/api/clients/pickup-requests/create/`
- **Purpose**: Request waste collection from their location
- **Data Stored**: 
  - `PickupRequest` model: requested_date, preferred_time, status (pending → scheduled → in_progress → completed)
- **Note**: Client can create pickup request even without recording waste bags (for flexibility)

---

### **Phase 2: Collection (Collector)**

#### Step 2.1: Collector Views Pickup Requests
- **Who**: Collectors (employee_type = 'collector')
- **Action**: View pending pickup requests in their assigned area
- **API**: `/api/employees/dashboard/` shows pending pickups
- **Data**: See client name, address, requested date/time, area

#### Step 2.2: Collector Picks Up Waste
- **Who**: Collectors
- **Action**: Physically collects waste from client location
- **Real-world**: Collector goes to client's address on scheduled date/time

#### Step 2.3: Collector Confirms Pickup
- **Who**: Collectors
- **Action**: Complete pickup via `/api/employees/pickup-requests/<pickup_id>/complete/`
- **Input**: 
  - `biodegradable_bags`: Number of biodegradable bags collected
  - `non_biodegradable_bags`: Number of non-biodegradable bags collected
  - `notes`: Optional notes
- **What Happens**:
  1. Creates `CollectionRecord` (links to `PickupRequest`)
  2. Updates `PickupRequest.status` to 'completed'
  3. Records bag counts (bio/non-bio)
- **Data Stored**: 
  - `CollectionRecord`: collector, client, pickup_request, collection_date, bag counts

---

### **Phase 3: Sorting (Sorter)**

#### Step 3.1: Sorter Views Assigned Collections
- **Who**: Sorters (employee_type = 'sorter')
- **Action**: View collection records that need sorting
- **API**: `/api/employees/sorting-records/` or dashboard
- **Data**: See collection records with bag counts

#### Step 3.2: Sorter Sorts Waste
- **Who**: Sorters
- **Action**: Physically sorts collected waste into biodegradable and non-biodegradable
- **Real-world**: Sorter opens bags and separates waste types

#### Step 3.3: Sorter Records Sorting Results
- **Who**: Sorters
- **Action**: Create sorting record via `/api/employees/sorting-records/create/`
- **Input**:
  - `collection_record`: ID of the CollectionRecord being sorted
  - `biodegradable_processed`: Number of bags processed as biodegradable
  - `non_biodegradable_processed`: Number of bags processed as non-biodegradable
  - `notes`: Optional notes
- **Data Stored**: 
  - `SortingRecord`: sorter, collection_record, processed counts, sorting_date

---

### **Phase 4: Listing (Lister)**

#### Step 4.1: Lister Views Sorted Waste
- **Who**: Listers (employee_type = 'lister')
- **Action**: View sorting records and record them in inventory
- **API**: `/api/employees/dashboard/` or `/api/waste/inventory/`
- **Purpose**: List sorted waste by area, date, type for analytics

#### Step 4.2: Lister Records Sorted Waste
- **Who**: Listers
- **Action**: Create waste inventory/processing records
- **API**: `/api/waste/processing/create/` or `/api/waste/inventory/`
- **Data Stored**: 
  - `WasteInventory`: area, waste_type, current_stock (in kg)
  - `WasteProcessing`: waste_type, processing_type, quantity_processed, area
- **Purpose**: 
  - Track sorted waste quantities by area
  - Feed data into analytics (bar charts, pie charts)
  - Prepare waste for processing (composting, recycling, etc.)

---

### **Phase 5: Processing & Production (Monitor)**

#### Step 5.1: Monitor Views Waste Inventory
- **Who**: Monitors (employee_type = 'monitor')
- **Action**: View waste inventory and processing records
- **API**: `/api/employees/dashboard/` or `/api/waste/`
- **Purpose**: Monitor waste quantities by area, type, date

#### Step 5.2: Monitor Records Biogas Production
- **Who**: Monitors
- **Action**: Record biogas production from biodegradable waste
- **API**: `/api/waste/biogas/create/`
- **Input**:
  - `area`: Area where biogas was produced
  - `production_date`: Date of production
  - `biogas_volume`: Volume in cubic meters (m³)
  - `methane_percentage`: Methane content percentage
  - `energy_generated`: Energy in kWh
- **Data Stored**: 
  - `BiogasProduction`: area, production_date, volume, energy, recorded_by

#### Step 5.3: Monitor Records Fertilizer Production
- **Who**: Monitors
- **Action**: Record fertilizer production from biodegradable waste
- **API**: `/api/waste/fertilizer/create/`
- **Input**:
  - `area`: Area where fertilizer was produced
  - `production_date`: Date of production
  - `fertilizer_type`: compost/organic/bio_fertilizer
  - `quantity_produced`: Quantity in kg
  - `quality_grade`: A, B, or C grade
- **Data Stored**: 
  - `FertilizerProduction`: area, production_date, type, quantity, quality

#### Step 5.4: Monitor Manages E-commerce Inventory
- **Who**: Monitors
- **Action**: Link production to e-commerce products
- **API**: `/api/ecommerce/products/` and `/api/ecommerce/inventory/`
- **Process**:
  1. Create/Update `Product` (biogas or fertilizer)
  2. Create `ProductSource` linking product to `BiogasProduction` or `FertilizerProduction`
  3. Update `Inventory.stock_quantity` based on production
- **Purpose**: Make products available for sale in e-commerce

---

### **Phase 6: E-commerce (Clients & Admin)**

#### Step 6.1: Products Available for Sale
- **Who**: System (Monitor/Admin creates products)
- **Action**: Products created from biogas/fertilizer production
- **Data**: `Product` model with stock_quantity, price, unit

#### Step 6.2: Clients Browse & Purchase
- **Who**: Clients
- **Action**: Browse products, add to cart, place orders
- **API**: 
  - `/api/ecommerce/products/` - Browse products
  - `/api/ecommerce/cart/` - Manage cart
  - `/api/ecommerce/orders/create/` - Place order
- **Data Stored**: 
  - `Order`: customer info, total_amount, status
  - `OrderItem`: product, quantity, unit_price

#### Step 6.3: Admin/Employee Manages Orders
- **Who**: Admin or assigned employees
- **Action**: Update order status (pending → confirmed → processing → shipped → delivered)
- **API**: `/api/ecommerce/orders/<id>/update/`

---

### **Phase 7: Analytics & Reporting (Admin & Monitor)**

#### Step 7.1: View Analytics Dashboards
- **Who**: Admin, Monitor, Lister
- **Action**: View analytics data
- **API**: `/api/analytics/` endpoints
- **Data**: 
  - Daily/Monthly/Yearly analytics
  - Waste contribution by area
  - Performance metrics
  - Charts: Bar graphs (waste by day/area), Pie charts (biodegradable contributors)

#### Step 7.2: Generate Reports
- **Who**: Admin
- **Action**: Generate and export reports
- **API**: `/api/analytics/reports/create/` and `/api/analytics/reports/<id>/download/`
- **Formats**: Excel (.xlsx), PDF
- **Content**: Waste data, production data, employee attendance, etc.

---

## 🔑 Complete Data Flow Diagram

### End-to-End Waste-to-Product Pipeline

```
┌─────────────────────────────────────────────────────────────────┐
│ PHASE 1: CLIENT WASTE GENERATION                                │
└─────────────────────────────────────────────────────────────────┘
    Client
      │
      ├─→ WasteBag (self-reported waste tracking)
      │   └─→ bag_type, quantity, date_provided
      │
      └─→ PickupRequest (schedules collection)
          └─→ requested_date, preferred_time, status: 'pending'

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 2: COLLECTION (Collector)                                 │
└─────────────────────────────────────────────────────────────────┘
    Collector (assigned to area)
      │
      └─→ CollectionRecord (confirms actual pickup)
          ├─→ Links to: PickupRequest (status → 'completed')
          ├─→ biodegradable_bags (count)
          ├─→ non_biodegradable_bags (count)
          └─→ collection_date, collector, client

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 3: SORTING (Sorter)                                       │
└─────────────────────────────────────────────────────────────────┘
    Sorter (assigned to area)
      │
      └─→ SortingRecord (records physical sorting results)
          ├─→ Links to: CollectionRecord
          ├─→ biodegradable_processed (bags sorted as bio)
          ├─→ non_biodegradable_processed (bags sorted as non-bio)
          └─→ sorting_date, sorter

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 4: INVENTORY LISTING (Lister)                             │
└─────────────────────────────────────────────────────────────────┘
    Lister (assigned to area)
      │
      └─→ WasteInventory (tracks sorted waste by area/type)
          ├─→ Links to: Area, WasteType
          ├─→ current_stock (in kg, calculated from sorted bags)
          └─→ updated_by, last_updated

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 5: PROCESSING & PRODUCTION (Monitor)                      │
└─────────────────────────────────────────────────────────────────┘
    Monitor (assigned to area)
      │
      ├─→ BiogasProduction (from biodegradable waste)
      │   ├─→ Links to: Area
      │   ├─→ biogas_volume (m³)
      │   ├─→ methane_percentage (%)
      │   └─→ energy_generated (kWh)
      │
      └─→ FertilizerProduction (from biodegradable waste)
          ├─→ Links to: Area
          ├─→ fertilizer_type (compost/organic/bio_fertilizer)
          ├─→ quantity_produced (kg)
          └─→ quality_grade (A/B/C)

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 6: E-COMMERCE PRODUCT CREATION (Monitor/Admin)            │
└─────────────────────────────────────────────────────────────────┘
    Monitor/Admin
      │
      └─→ Product (sellable items)
          ├─→ Links to: ProductSource (connects to Biogas/Fertilizer)
          ├─→ name, price, unit, stock_quantity
          ├─→ Inventory (tracks current_stock, reserved_stock)
          └─→ is_available (boolean)

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 7: SALES (Client)                                         │
└─────────────────────────────────────────────────────────────────┘
    Client
      │
      ├─→ Cart (shopping cart items)
      │   └─→ CartItem (product, quantity)
      │
      └─→ Order (purchase completion)
          ├─→ Links to: Cart
          ├─→ OrderItem (product, quantity, unit_price)
          └─→ total_amount, status, shipping_address

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 8: ANALYTICS & REPORTING (Admin/Monitor)                  │
└─────────────────────────────────────────────────────────────────┘
    Admin/Monitor
      │
      └─→ Analytics Dashboard
          ├─→ Waste collection trends (by area, date, type)
          ├─→ Production efficiency metrics
          ├─→ E-commerce sales reports
          └─→ Employee performance tracking
```

### Database Relationships

- **PickupRequest** → **CollectionRecord** (one-to-one)
- **CollectionRecord** → **SortingRecord** (one-to-one)
- **SortingRecord** → **WasteInventory** (many-to-one via area/waste_type)
- **BiogasProduction** → **Product** (many-to-many via ProductSource)
- **FertilizerProduction** → **Product** (many-to-many via ProductSource)
- **Product** → **Inventory** (one-to-one)
- **Product** → **OrderItem** → **Order** (many-to-many)

---

## 📊 Role-Specific Responsibilities

### **Client**
- Register account
- Record waste bags (track daily/monthly waste)
- Create pickup requests
- Browse and purchase products from e-commerce
- View own dashboard (waste bags, pickup requests, charts)
- Frontend routes: `/client/dashboard`, `/client/waste-bags`, `/client/pickup-requests`

### **Collector**
- View pickup requests in assigned area
- Complete pickup requests (record bag counts)
- View collection history (monthly calendar view)
- Request leave
- Frontend routes: `/employee/dashboard`, `/employee/complete-pickup`

### **Sorter**
- View collection records needing sorting
- Create sorting records (record bio/non-bio processed)
- View assigned shifts
- Request leave
- Frontend routes: `/employee/create-sorting`, `/employee/dashboard`

### **Lister**
- View sorting records
- Record sorted waste into inventory (by area, type, date)
- View analytics (bar charts, pie charts by area/month)
- Request leave
- Frontend routes: `/employee/create-inventory`, `/employee/dashboard`

### **Monitor**
- View all waste data (by area, type, date)
- Record biogas production
- Record fertilizer production
- Manage e-commerce inventory (link production to products)
- View analytics and charts
- Request leave
- Frontend routes: `/employee/record-production`, `/ecommerce/manage-products`

### **Admin**
- View all employee attendance
- Approve/reject leave requests
- View all analytics and reports
- Export data (Excel, PDF)
- Manage all system data
- View e-commerce dashboard
- Manage staffing (create/update/delete employees and assign roles/areas)
- Frontend routes: `/admin/dashboard`, `/admin/reports`, `/admin/approvals`

---

## 🎯 Why Each Step Exists

### **Waste Bags (Client)**
- **Purpose**: Clients track their waste BEFORE pickup
- **Benefit**: Historical tracking, personal analytics, accountability
- **Example**: Client can see "I provided 15 bags this month"

### **Pickup Request (Client)**
- **Purpose**: Schedule when waste should be collected
- **Benefit**: Organized collection, route planning for collectors

### **Collection Record (Collector)**
- **Purpose**: Record actual bags collected (may differ from client's count)
- **Benefit**: Accurate data, collector accountability

### **Sorting Record (Sorter)**
- **Purpose**: Record how waste was sorted (bio vs non-bio)
- **Benefit**: Quality control, accurate processing data

### **Waste Inventory (Lister)**
- **Purpose**: Track sorted waste quantities by area for analytics
- **Benefit**: Area-wise contribution tracking, chart generation

### **Production Records (Monitor)**
- **Purpose**: Track biogas and fertilizer production from waste
- **Benefit**: Production monitoring, e-commerce inventory management

### **E-commerce Products**
- **Purpose**: Sell waste by-products (biogas, fertilizer)
- **Benefit**: Revenue generation, circular economy

---

## 🚀 Quick Start Guide

### Setup
1. **Start Services**: `docker-compose up --build`
2. **Run Migrations**: `docker-compose exec backend python manage.py migrate`
3. **Seed Demo Data**: `docker-compose exec backend python manage.py seed_demo_data`

### Testing the Complete Workflow

**All demo accounts use password: `DemoPass123!`**

1. **Client Registration & Waste Tracking**
   - Visit: `http://localhost:3000/register`
   - Register a new client account
   - Login and navigate to `/client/waste-bags`
   - Add waste bags (biodegradable/non-biodegradable/mixed)
   - Create a pickup request at `/client/pickup-requests`

2. **Collection (Collector)**
   - Login as: `collector_carlos` or `collector_dina`
   - View pending pickups on dashboard
   - Complete pickup at `/employee/complete-pickup`
   - Records actual bag counts (may differ from client's count)

3. **Sorting (Sorter)**
   - Login as: `sorter_sophia` or `sorter_sam`
   - View pending collections on dashboard
   - Create sorting record at `/employee/create-sorting`
   - Records biodegradable vs non-biodegradable processed bags

4. **Inventory Listing (Lister)**
   - Login as: `lister_liam` or `lister_lara`
   - View sorted waste records on dashboard
   - Create inventory record at `/employee/create-inventory`
   - Auto-fills from sorting records (area, waste type, weight)
   - Tracks waste by area and type for analytics

5. **Production & E-commerce (Monitor)**
   - Login as: `monitor_mia` or `monitor_malik`
   - Record biogas production at `/employee/record-production`
   - Record fertilizer production at `/employee/record-production`
   - Manage products at `/ecommerce/manage-products`
   - Link production records to sellable products
   - View e-commerce dashboard at `/ecommerce/dashboard`

6. **Client Shopping**
   - Login as any client (e.g., `client_alice`)
   - Browse products at `/ecommerce/products`
   - Add items to cart at `/ecommerce/cart`
   - Place orders (checkout flow)

7. **Admin Management**
   - Login as admin (create superuser if needed)
   - View analytics at `/admin/dashboard`
   - Manage employees (create/update/delete) in Staff Management section
   - Approve/reject leave requests at `/admin/approvals`
   - Generate reports at `/admin/reports`

---

## 📝 Notes

- **Waste Bags vs Collection Records**: 
  - Waste Bags = Client's self-reported count (before pickup)
  - Collection Records = Collector's actual count (after pickup)
  - These may differ, and Collection Record is the official count

- **Sorting vs Listing**:
  - Sorting = Physical separation of waste (Sorter)
  - Listing = Recording sorted waste in system inventory (Lister)

- **Production vs Products**:
  - Production = Actual biogas/fertilizer produced (Monitor records)
  - Products = E-commerce items created from production (Monitor links)

- **All employees can request leave** (sick/vacation), which Admin approves/rejects.

