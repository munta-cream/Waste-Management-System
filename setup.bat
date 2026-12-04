@echo off
REM Waste Management System Setup Script for Windows

echo 🚀 Setting up Waste Management System...

REM Check if Docker is installed
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not installed. Please install Docker Desktop first.
    pause
    exit /b 1
)

REM Check if Docker Compose is installed
docker-compose --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker Compose is not installed. Please install Docker Compose first.
    pause
    exit /b 1
)

REM Create necessary directories
echo 📁 Creating directories...
if not exist "backend\media" mkdir backend\media
if not exist "backend\staticfiles" mkdir backend\staticfiles
if not exist "frontend\node_modules" mkdir frontend\node_modules
if not exist "nginx" mkdir nginx

REM Set up environment files
echo ⚙️ Setting up environment files...

REM Backend environment
(
echo # Django Settings
echo SECRET_KEY=django-insecure-^5*fmmzb6%%r559-n^hg+o)k@%%08bjkx0g1lo62rva^f_5e$&*a
echo DEBUG=True
echo ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0
echo.
echo # Database Settings
echo DATABASE_NAME=waste_management_db
echo DATABASE_USER=postgres
echo DATABASE_PASSWORD=password
echo DATABASE_HOST=db
echo DATABASE_PORT=5432
echo.
echo # Email Settings
echo EMAIL_HOST=smtp.gmail.com
echo EMAIL_PORT=587
echo EMAIL_USE_TLS=True
echo EMAIL_HOST_USER=your-email@gmail.com
echo EMAIL_HOST_PASSWORD=your-app-password
echo.
echo # Redis Settings
echo REDIS_URL=redis://redis:6379/0
echo.
echo # File Upload Settings
echo MAX_UPLOAD_SIZE=10485760
) > backend\.env

REM Frontend environment
(
echo REACT_APP_API_URL=http://localhost:8000/api
) > frontend\.env

echo ✅ Environment files created

REM Build and start services
echo 🐳 Building and starting Docker containers...
docker-compose up --build -d

REM Wait for services to be ready
echo ⏳ Waiting for services to be ready...
timeout /t 30 /nobreak >nul

REM Run database migrations
echo 🗄️ Running database migrations...
docker-compose exec backend python manage.py migrate

REM Create superuser
echo 👤 Creating superuser...
docker-compose exec backend python manage.py shell -c "from accounts.models import User; User.objects.create_superuser('admin', 'admin@example.com', 'admin123', user_type='admin') if not User.objects.filter(username='admin').exists() else print('Superuser already exists')"

REM Collect static files
echo 📦 Collecting static files...
docker-compose exec backend python manage.py collectstatic --noinput

echo ✅ Setup completed successfully!
echo.
echo 🌐 Access the application:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:8000/api/
echo    Admin Panel: http://localhost:8000/admin/
echo.
echo 👤 Default admin credentials:
echo    Username: admin
echo    Password: admin123
echo.
echo 📚 For more information, check the README.md file
pause
