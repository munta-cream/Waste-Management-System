# Waste Management System

A comprehensive waste management system built with Django REST Framework backend and React TypeScript frontend, featuring client management, employee workflows, analytics, and e-commerce functionality.

## 🚀 Quick Setup

```bash
# Start all services
docker-compose up --build

# Run migrations and seed demo data (first time only)
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py seed_demo_data
```

**Access:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/api/
- Admin Panel: http://localhost:8000/admin/

**Demo Accounts (Password: `DemoPass123!`):**
- Clients: `client_alice`, `client_bob`, `client_charlie`
- Employees: `collector_carlos`, `sorter_sophia`, `lister_liam`, `monitor_mia`

## 📋 Features

### Client Features
- Account registration and waste bag tracking
- Pickup request scheduling
- E-commerce product browsing and cart

### Employee Features
- **Collector**: View and complete pickup requests
- **Sorter**: Process collected waste into categories
- **Lister**: Manage waste inventory and processing records
- **Monitor**: Record biogas/fertilizer production and manage e-commerce products

### Admin Features
- Employee management (create, update, delete)
- System analytics and reporting
- Leave request approvals

## 🏗️ Tech Stack

**Backend:**
- Django REST Framework
- PostgreSQL
- Redis & Celery
- JWT Authentication

**Frontend:**
- React 18 with TypeScript
- Material-UI
- React Query
- React Router

**Infrastructure:**
- Docker & Docker Compose
- Nginx

## 📁 Project Structure

```
waste_management_system/
├── backend/          # Django REST API
├── frontend/         # React TypeScript app
├── docs/             # Documentation
└── docker-compose.yml
```

## 📚 Documentation

- **Quick Start**: See `QUICK_START.md` for detailed setup instructions
- **Workflow Guide**: See `docs/WORKFLOW_GUIDE.md` for system workflow and data flow

## 🔧 Configuration

### Backend Environment Variables
```env
SECRET_KEY=your-secret-key
DEBUG=True
DATABASE_NAME=waste_management_db
DATABASE_USER=postgres
DATABASE_PASSWORD=password
```

### Frontend Environment Variables
```env
REACT_APP_API_URL=http://localhost:8000/api
```

## 🧪 Testing

```bash
# Backend tests
docker-compose exec backend python manage.py test

# Frontend tests
cd frontend && npm test
```

## 🚀 Deployment

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📝 API Endpoints

- Authentication: `/api/auth/`
- Clients: `/api/clients/`
- Employees: `/api/employees/`
- Waste Management: `/api/waste/`
- Analytics: `/api/analytics/`
- E-commerce: `/api/ecommerce/`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License
