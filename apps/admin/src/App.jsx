import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import AdminLayout from './components/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import DashboardView from './pages/DashboardView';
import OrdersView from './pages/OrdersView';
import LiveDeliveriesView from './pages/LiveDeliveriesView';
import CustomersView from './pages/CustomersView';
import VendorsView from './pages/VendorsView';
import DeliveryPartnersView from './pages/DeliveryPartnersView';
import TrainsView from './pages/TrainsView';
import StationsView from './pages/StationsView';
import FoodManagementView from './pages/FoodManagementView';
import FinanceView from './pages/FinanceView';
import RailwayApiView from './pages/RailwayApiView';
import RailwayIntelligenceView from './pages/RailwayIntelligenceView';
import SupportTicketsView from './pages/SupportTicketsView';
import CmsView from './pages/CmsView';
import SettingsView from './pages/SettingsView';
import AuditLogsView from './pages/AuditLogsView';
import ReportsView from './pages/ReportsView';
import MarketingView from './pages/MarketingView';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('pjm_admin_token');
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <DashboardView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute>
              <OrdersView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/deliveries"
          element={
            <ProtectedRoute>
              <LiveDeliveriesView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/booking-rules"
          element={
            <ProtectedRoute>
              <SettingsView defaultTab="booking-rules" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute>
              <CustomersView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/vendors"
          element={
            <ProtectedRoute>
              <VendorsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/delivery-partners"
          element={
            <ProtectedRoute>
              <DeliveryPartnersView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/trains"
          element={
            <ProtectedRoute>
              <TrainsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/stations"
          element={
            <ProtectedRoute>
              <StationsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/food"
          element={
            <ProtectedRoute>
              <FoodManagementView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/finance"
          element={
            <ProtectedRoute>
              <FinanceView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute>
              <ReportsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/marketing"
          element={
            <ProtectedRoute>
              <MarketingView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/railway-api"
          element={
            <ProtectedRoute>
              <RailwayIntelligenceView defaultSection="monitoring" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/railway/:sub"
          element={
            <ProtectedRoute>
              <RailwayIntelligenceView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/railway"
          element={
            <ProtectedRoute>
              <RailwayIntelligenceView defaultSection="tracking" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/support"
          element={
            <ProtectedRoute>
              <SupportTicketsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/cms"
          element={
            <ProtectedRoute>
              <CmsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute>
              <SettingsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit-logs"
          element={
            <ProtectedRoute>
              <AuditLogsView />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  </LanguageProvider>
  );
}

