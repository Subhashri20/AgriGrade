import { Routes, Route, Navigate } from 'react-router-dom';
import {
  FiHome,
  FiPackage,
  FiTrendingUp,
  FiUser,
  FiUsers,
  FiClipboard,
  FiDollarSign,
  FiGrid,
  FiShoppingBag,
  FiBarChart2,
  FiShoppingCart,
} from 'react-icons/fi';

import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Public & Auth Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import ProfilePage from './pages/common/ProfilePage';

// Farmer Pages
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import FarmerCropsPage from './pages/farmer/FarmerCropsPage';
import FarmerSalesPage from './pages/farmer/FarmerSalesPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminInspectionsPage from './pages/admin/AdminInspectionsPage';
import AdminPricingPage from './pages/admin/AdminPricingPage';
import AdminMarketplacePage from './pages/admin/AdminMarketplacePage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

// Buyer Pages
import BuyerDashboard from './pages/buyer/BuyerDashboard';
import MarketplacePage from './pages/buyer/MarketplacePage';
import CropDetailsPage from './pages/buyer/CropDetailsPage';
import CartCheckoutPage from './pages/buyer/CartCheckoutPage';
import BuyerOrdersPage from './pages/buyer/BuyerOrdersPage';

const FARMER_NAV = [
  { to: '/farmer', label: 'Dashboard', icon: FiHome, end: true },
  { to: '/farmer/crops', label: 'My Crops & Quality', icon: FiPackage },
  { to: '/farmer/sales', label: 'Sales & Orders', icon: FiTrendingUp },
  { to: '/farmer/profile', label: 'Farmer Profile', icon: FiUser },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: FiHome, end: true },
  { to: '/admin/inspections', label: 'Quality Inspections', icon: FiClipboard },
  { to: '/admin/pricing', label: 'Price Management', icon: FiDollarSign },
  { to: '/admin/marketplace', label: 'Marketplace & Categories', icon: FiGrid },
  { to: '/admin/orders', label: 'Orders', icon: FiShoppingBag },
  { to: '/admin/users', label: 'Farmers & Buyers', icon: FiUsers },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: FiBarChart2 },
  { to: '/admin/profile', label: 'Admin Profile', icon: FiUser },
];

const BUYER_NAV = [
  { to: '/buyer', label: 'Dashboard', icon: FiHome, end: true },
  { to: '/buyer/marketplace', label: 'Crop Marketplace', icon: FiGrid },
  { to: '/buyer/cart', label: 'Cart & Checkout', icon: FiShoppingCart },
  { to: '/buyer/orders', label: 'My Orders', icon: FiShoppingBag },
  { to: '/buyer/profile', label: 'Buyer Profile', icon: FiUser },
];

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/marketplace" element={<MarketplacePage isPublic />} />
      <Route path="/marketplace/:id" element={<CropDetailsPage isPublic />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Farmer Protected Routes */}
      <Route
        path="/farmer"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            <DashboardLayout roleLabel="Farmer Portal" navItems={FARMER_NAV} />
          </ProtectedRoute>
        }
      >
        <Route index element={<FarmerDashboard />} />
        <Route path="crops" element={<FarmerCropsPage />} />
        <Route path="sales" element={<FarmerSalesPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Admin Protected Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout
              roleLabel="Admin Control Center"
              navItems={ADMIN_NAV}
              accentBadge="bg-amber-100 text-amber-800"
            />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="inspections" element={<AdminInspectionsPage />} />
        <Route path="pricing" element={<AdminPricingPage />} />
        <Route path="marketplace" element={<AdminMarketplacePage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Buyer Protected Routes */}
      <Route
        path="/buyer"
        element={
          <ProtectedRoute allowedRoles={['buyer']}>
            <DashboardLayout
              roleLabel="Buyer Marketplace"
              navItems={BUYER_NAV}
              accentBadge="bg-blue-100 text-blue-800"
            />
          </ProtectedRoute>
        }
      >
        <Route index element={<BuyerDashboard />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="marketplace/:id" element={<CropDetailsPage />} />
        <Route path="cart" element={<CartCheckoutPage />} />
        <Route path="orders" element={<BuyerOrdersPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
