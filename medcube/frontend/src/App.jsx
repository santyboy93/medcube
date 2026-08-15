import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ChatWidget from './components/ChatWidget';
import SplashScreen from './components/SplashScreen';
import useAuthStore from './store/authStore';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Checkout from './pages/Checkout';
import OrderTracking from './pages/OrderTracking';
import OrderHistory from './pages/OrderHistory';
import Prescriptions from './pages/Prescriptions';
import OffersZone from './pages/OffersZone';
import Locator from './pages/Locator';
import Profile from './pages/Profile';
import Support from './pages/Support';
import Wishlist from './pages/Wishlist';
import AdminDashboard from './pages/AdminDashboard';
import AddProduct from './pages/AddProduct';
import AdminInventory from './pages/AdminInventory';
import AdminOrders from './pages/AdminOrders';
import AdminOffers from './pages/AdminOffers';
import AdminCustomers from './pages/AdminCustomers';
import AdminPrescriptions from './pages/AdminPrescriptions';
import Cart from './pages/Cart';
import BlogDetail from './pages/BlogDetail';
import Toast from './components/Toast';
import AdminTickets from './pages/AdminTickets';
import AdminRoute from './components/AdminRoute';

function Layout({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <main className="flex-grow flex flex-col">
        {children}
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}

// Root route: show Dashboard for authenticated users, else send guests to login.
function Home() {
  const token = useAuthStore((s) => s.token);
  return token ? <Layout><Dashboard /></Layout> : <Navigate to="/login" replace />;
}

// Block customer-only pages (support / cart / wishlist) for the admin persona.
function BlockIfAdmin({ children, redirect = '/admin' }) {
  const role = useAuthStore((s) => s.user?.role);
  if (role === 'admin') return <Navigate to={redirect} replace />;
  return children;
}

// Catch-all: send admins to the admin panel, signed-in users to the dashboard, guests to login.
function Fallback() {
  const { token, user } = useAuthStore();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (token) return <Navigate to="/" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  const [splashDone, setSplashDone] = useState(() => {
    // Only show splash on first visit per session
    return sessionStorage.getItem('mc_splash_seen') === 'true';
  });

  const handleSplashComplete = useCallback(() => {
    sessionStorage.setItem('mc_splash_seen', 'true');
    setSplashDone(true);
  }, []);

  return (
    <BrowserRouter>
      {!splashDone && <SplashScreen onComplete={handleSplashComplete} />}
      <Routes>
        {/* Public auth routes — /register redirects to /login (Sign Up tab) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />

        {/* Public + Layout pages (guest can browse) */}
        <Route path="/offers" element={<Layout><OffersZone /></Layout>} />
        <Route path="/orders" element={<Layout><Orders /></Layout>} />
        <Route path="/locator" element={<Layout><Locator /></Layout>} />
        <Route path="/blog/:id" element={<Layout><BlogDetail /></Layout>} />

        {/* Customer-only pages — admin is redirected away */}
        <Route path="/cart" element={<BlockIfAdmin><Layout><Cart /></Layout></BlockIfAdmin>} />
        <Route path="/wishlist" element={<BlockIfAdmin><Layout><Wishlist /></Layout></BlockIfAdmin>} />
        <Route path="/support" element={<BlockIfAdmin><Layout><Support /></Layout></BlockIfAdmin>} />

        <Route path="/" element={<Home />} />

        {/* Protected routes (requires authentication) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<Layout><Checkout /></Layout>} />
          <Route path="/order-tracking/:id" element={<Layout><OrderTracking /></Layout>} />
          <Route path="/order-history" element={<Layout><OrderHistory /></Layout>} />
          <Route path="/prescriptions" element={<Layout><Prescriptions /></Layout>} />
          <Route path="/profile" element={<Layout><Profile /></Layout>} />
          <Route path="/wishlist" element={<BlockIfAdmin><Layout><Wishlist /></Layout></BlockIfAdmin>} />
        </Route>

        {/* Admin-only routes */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<Layout><AdminDashboard /></Layout>} />
          <Route path="/admin/products" element={<Layout><AddProduct /></Layout>} />
          <Route path="/admin/inventory" element={<Layout><AdminInventory /></Layout>} />
          <Route path="/admin/orders" element={<Layout><AdminOrders /></Layout>} />
          <Route path="/admin/offers" element={<Layout><AdminOffers /></Layout>} />
          <Route path="/admin/customers" element={<Layout><AdminCustomers /></Layout>} />
          <Route path="/admin/prescriptions" element={<Layout><AdminPrescriptions /></Layout>} />
          <Route path="/admin/tickets" element={<Layout><AdminTickets /></Layout>} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Fallback />} />
      </Routes>
      {/* Global toast container — mounted outside Layout so it shows on every route (incl. login). */}
      <Toast />
    </BrowserRouter>
  );
}
