import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout/Layout';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ClientDashboard from './pages/Client/ClientDashboard';
import EmployeeDashboard from './pages/Employee/EmployeeDashboard';
import AdminDashboard from './pages/Admin/AdminDashboard';
import WasteBags from './pages/Client/WasteBags';
import PickupRequests from './pages/Client/PickupRequests';
import Shifts from './pages/Employee/Shifts';
import Attendance from './pages/Employee/Attendance';
import LeaveRequests from './pages/Employee/LeaveRequests';
import CompletePickup from './pages/Employee/CompletePickup';
import CreateSorting from './pages/Employee/CreateSorting';
import CreateInventory from './pages/Employee/CreateInventory';
import RecordProduction from './pages/Employee/RecordProduction';
import Reports from './pages/Admin/Reports';
import LeaveApprovals from './pages/Admin/LeaveApprovals';
import EcommerceDashboard from './pages/Ecommerce/EcommerceDashboard';
import Products from './pages/Ecommerce/Products';
import Cart from './pages/Ecommerce/Cart';
import Orders from './pages/Ecommerce/Orders';
import ManageProducts from './pages/Ecommerce/ManageProducts';
import LoadingSpinner from './components/Common/LoadingSpinner';

type RoleGuardProps = {
  allowedRoles: Array<'client' | 'employee' | 'admin'>;
  children: React.ReactNode;
};

/**
 * Small helper that keeps each section honest:
 * - Clients can only hit /client/*
 * - Employees stay inside /employee/*
 * - Admins live under /admin/*
 * If someone bookmarks the wrong area we softly bounce them back to
 * the dashboard that matches their role so they stay in their lane.
 */
const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { user } = useAuth();

  if (!user) return null;

  const userRole = (user as any)?.user_type;
  // Ensure userRole is valid before navigating
  if (!userRole || !allowedRoles.includes(userRole)) {
    // Default to client dashboard if role is invalid
    const defaultRole = userRole && ['client', 'employee', 'admin'].includes(userRole) ? userRole : 'client';
    return <Navigate to={`/${defaultRole}/dashboard`} replace />;
  }

  return <>{children}</>;
};

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return (
      <Box>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Box>
    );
  }

  // Ensure user_type is valid before navigation
  const userType = user?.user_type;
  const defaultDashboard = userType && ['client', 'employee', 'admin'].includes(userType) 
    ? `/${userType}/dashboard` 
    : '/client/dashboard';

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to={defaultDashboard} replace />} />
        <Route
          path="/client/*"
          element={
            <RoleGuard allowedRoles={['client']}>
              <ClientRoutes />
            </RoleGuard>
          }
        />
        <Route
          path="/employee/*"
          element={
            <RoleGuard allowedRoles={['employee']}>
              <EmployeeRoutes />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/*"
          element={
            <RoleGuard allowedRoles={['admin']}>
              <AdminRoutes />
            </RoleGuard>
          }
        />
        <Route path="/ecommerce/*" element={<EcommerceRoutes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

// Client Routes
function ClientRoutes() {
  return (
    <Routes>
      <Route path="dashboard" element={<ClientDashboard />} />
      <Route path="waste-bags" element={<WasteBags />} />
      <Route path="pickup-requests" element={<PickupRequests />} />
      <Route path="*" element={<Navigate to="/client/dashboard" replace />} />
    </Routes>
  );
}

// Employee Routes
function EmployeeRoutes() {
  return (
    <Routes>
      <Route path="dashboard" element={<EmployeeDashboard />} />
      <Route path="shifts" element={<Shifts />} />
      <Route path="attendance" element={<Attendance />} />
      <Route path="leave-requests" element={<LeaveRequests />} />
      <Route path="complete-pickup" element={<CompletePickup />} />
      <Route path="create-sorting" element={<CreateSorting />} />
      <Route path="create-inventory" element={<CreateInventory />} />
      <Route path="record-production" element={<RecordProduction />} />
      <Route path="*" element={<Navigate to="/employee/dashboard" replace />} />
    </Routes>
  );
}

// Admin Routes
function AdminRoutes() {
  return (
    <Routes>
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="analytics" element={<AdminDashboard />} />
      <Route path="reports" element={<Reports />} />
      <Route path="approvals" element={<LeaveApprovals />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
}

// Ecommerce Routes
function EcommerceRoutes() {
  const { user } = useAuth();
  const employeeType = (user as any)?.employee_profile?.employee_type;
  const isClient = user?.user_type === 'client';
  const isAdmin = user?.user_type === 'admin';
  const isMonitor = user?.user_type === 'employee' && employeeType === 'monitor';
  const hasManagementAccess = isAdmin || isMonitor;

  if (!hasManagementAccess && !isClient) {
    return (
      <Routes>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {hasManagementAccess && (
        <>
          <Route path="dashboard" element={<EcommerceDashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="manage-products" element={<ManageProducts />} />
        </>
      )}
      {/* Clients (and everyone else) can browse products & use the cart */}
      <Route path="products" element={<Products />} />
      <Route path="cart" element={<Cart />} />
      <Route
        path="*"
        element={
          <Navigate
            to={hasManagementAccess ? '/ecommerce/dashboard' : '/ecommerce/products'}
            replace
          />
        }
      />
    </Routes>
  );
}

export default App;
