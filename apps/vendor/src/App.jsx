import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import VendorLayout from './components/VendorLayout';
import VendorLogin from './pages/VendorLogin';
import VendorRegister from './pages/VendorRegister';
import VendorDashboard from './pages/VendorDashboard';
import VendorOrders from './pages/VendorOrders';
import VendorMenu from './pages/VendorMenu';
import VendorInventory from './pages/VendorInventory';
import VendorAvailability from './pages/VendorAvailability';
import VendorTimer from './pages/VendorTimer';
import VendorPickup from './pages/VendorPickup';
import VendorEarnings from './pages/VendorEarnings';
import VendorSettlements from './pages/VendorSettlements';
import VendorReviews from './pages/VendorReviews';
import VendorSupport from './pages/VendorSupport';
import VendorNotifications from './pages/VendorNotifications';
import VendorProfile from './pages/VendorProfile';
import VendorDocuments from './pages/VendorDocuments';
import VendorDeliveryPartners from './pages/VendorDeliveryPartners';

function ProtectedVendorRoute({ children }) {
  const token = localStorage.getItem('pjm_vendor_token');
  if (!token) {
    return <Navigate to="/vendor/login" replace />;
  }
  return <VendorLayout>{children}</VendorLayout>;
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
        {/* Public Vendor Auth & Multi-Step Registration */}
        <Route path="/vendor/login" element={<VendorLogin />} />
        <Route path="/vendor/register" element={<VendorRegister />} />

        {/* Protected Vendor Operations */}
        <Route
          path="/vendor"
          element={
            <ProtectedVendorRoute>
              <VendorDashboard />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/orders"
          element={
            <ProtectedVendorRoute>
              <VendorOrders />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/menu"
          element={
            <ProtectedVendorRoute>
              <VendorMenu />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/categories"
          element={
            <ProtectedVendorRoute>
              <VendorMenu defaultTab="categories" />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/inventory"
          element={
            <ProtectedVendorRoute>
              <VendorInventory />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/availability"
          element={
            <ProtectedVendorRoute>
              <VendorAvailability />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/timer"
          element={
            <ProtectedVendorRoute>
              <VendorTimer />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/pickup"
          element={
            <ProtectedVendorRoute>
              <VendorPickup />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/delivery-partners"
          element={
            <ProtectedVendorRoute>
              <VendorDeliveryPartners />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/earnings"
          element={
            <ProtectedVendorRoute>
              <VendorEarnings />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/settlements"
          element={
            <ProtectedVendorRoute>
              <VendorSettlements />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/reviews"
          element={
            <ProtectedVendorRoute>
              <VendorReviews />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/complaints"
          element={
            <ProtectedVendorRoute>
              <VendorSupport />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/support"
          element={
            <ProtectedVendorRoute>
              <VendorSupport />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/notifications"
          element={
            <ProtectedVendorRoute>
              <VendorNotifications />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/profile"
          element={
            <ProtectedVendorRoute>
              <VendorProfile />
            </ProtectedVendorRoute>
          }
        />
        <Route
          path="/vendor/documents"
          element={
            <ProtectedVendorRoute>
              <VendorDocuments />
            </ProtectedVendorRoute>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/vendor" replace />} />
      </Routes>
    </BrowserRouter>
  </LanguageProvider>
  );
}
