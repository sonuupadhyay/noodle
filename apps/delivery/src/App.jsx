import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import DeliveryLogin from './pages/DeliveryLogin';
import DeliveryRegister from './pages/DeliveryRegister';
import DeliveryDashboard from './pages/DeliveryDashboard';
import AssignmentsView from './pages/AssignmentsView';
import ActiveDeliveryFlow from './pages/ActiveDeliveryFlow';
import NavigationMap from './pages/NavigationMap';
import EarningsView from './pages/EarningsView';
import HistoryView from './pages/HistoryView';
import NotificationsView from './pages/NotificationsView';
import ProfileView from './pages/ProfileView';
import SupportView from './pages/SupportView';

function ProtectedDeliveryRoute({ children }) {
  const token = localStorage.getItem('pjm_delivery_token');
  if (!token) {
    return <Navigate to="/delivery/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
        {/* Public Routes */}
        <Route path="/delivery/login" element={<DeliveryLogin />} />
        <Route path="/delivery/register" element={<DeliveryRegister />} />

        {/* Protected Delivery Operations Routes */}
        <Route
          path="/delivery"
          element={
            <ProtectedDeliveryRoute>
              <DeliveryDashboard />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/assignments"
          element={
            <ProtectedDeliveryRoute>
              <AssignmentsView />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/orders/:orderId"
          element={
            <ProtectedDeliveryRoute>
              <ActiveDeliveryFlow />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/navigation"
          element={
            <ProtectedDeliveryRoute>
              <NavigationMap />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/earnings"
          element={
            <ProtectedDeliveryRoute>
              <EarningsView />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/history"
          element={
            <ProtectedDeliveryRoute>
              <HistoryView />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/notifications"
          element={
            <ProtectedDeliveryRoute>
              <NotificationsView />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/profile"
          element={
            <ProtectedDeliveryRoute>
              <ProfileView />
            </ProtectedDeliveryRoute>
          }
        />
        <Route
          path="/delivery/support"
          element={
            <ProtectedDeliveryRoute>
              <SupportView />
            </ProtectedDeliveryRoute>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/delivery" replace />} />
      </Routes>
    </BrowserRouter>
  </LanguageProvider>
  );
}
