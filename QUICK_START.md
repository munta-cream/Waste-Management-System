# Quick Start Guide

## 🚀 Start the System

```bash
# Build and start all services
docker-compose up --build

# Or run in background
docker-compose up -d --build
```

## 📋 Initial Setup (First Time Only)

```bash
# 1. Run database migrations
docker-compose exec backend python manage.py migrate

# 2. Seed demo data (creates demo users and sample data)
docker-compose exec backend python manage.py seed_demo_data

# 3. (Optional) Create admin superuser
docker-compose exec backend python manage.py createsuperuser
```

## 🌐 Access the Application

- **Frontend**: http://localhost:3000
- **Client Signup**: http://localhost:3000/register (clients only)
- **Backend API**: http://localhost:8000/api/
- **Admin Panel**: http://localhost:8000/admin/

## 👤 Demo Accounts

**Password for all accounts: `DemoPass123!`**

### Clients
- `client_alice` / `alice@example.com`
- `client_bob` / `bob@example.com`
- `client_charlie` / `charlie@example.com`

### Employees
- `collector_carlos` - Collector
- `sorter_sophia` - Sorter
- `lister_liam` - Lister
- `monitor_mia` - Monitor

## 🔍 Debugging

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f frontend
docker-compose logs -f backend
```

### Check Service Status
```bash
docker-compose ps
```

### Restart Services
```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart frontend
```

### Enter Container
```bash
# Backend shell
docker-compose exec backend bash

# Frontend shell
docker-compose exec frontend sh
```

## 🐛 Common Issues

### Port Already in Use
```bash
# Find what's using the port
lsof -i :3000
lsof -i :8000

# Kill the process or change ports in docker-compose.yml
```

### Frontend Not Loading
1. Check logs: `docker-compose logs frontend`
2. Rebuild: `docker-compose up --build frontend`
3. Check browser console for errors

### Backend Not Responding
1. Check logs: `docker-compose logs backend`
2. Check database: `docker-compose ps db`
3. Run migrations: `docker-compose exec backend python manage.py migrate`

### Login Issues
1. Check browser console (F12)
2. Check network tab for API calls
3. Verify user exists: `docker-compose exec backend python manage.py shell`
   ```python
   from accounts.models import User
   User.objects.all()
   ```

## 🛑 Stop the System

```bash
# Stop services (keeps data)
docker-compose down

# Stop and remove volumes (deletes data)
docker-compose down -v
```

## ✅ Verification Checklist

After starting the system, verify:

- [ ] Frontend loads at http://localhost:3000
- [ ] Backend API responds at http://localhost:8000/api/
- [ ] Can login with demo accounts
- [ ] Browser console shows no errors
- [ ] Network tab shows successful API calls

## 🎯 Next Steps

1. Login as `client_alice` and test client workflow
2. Login as `collector_carlos` and test collector workflow
3. Test other user roles
4. Check all major features work correctly
5. Admin: Test staff management (add/update/delete employees)
