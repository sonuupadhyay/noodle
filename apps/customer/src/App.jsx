import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import LanguagePopup from './components/LanguagePopup';
import CartDrawer from './components/CartDrawer';
import KitchenConflictModal from './components/KitchenConflictModal';
import CartToast from './components/CartToast';
import { LanguageProvider } from './context/LanguageContext';
import { LocationProvider } from './context/LocationContext';
import { CartProvider } from './context/CartContext';
import HomePage from './pages/HomePage';
import RestaurantsPage from './pages/RestaurantsPage';
import RestaurantDetailPage from './pages/RestaurantDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import CustomerLoginPage from './pages/CustomerLoginPage';
import RegisterPage from './pages/RegisterPage';
import CustomerDashboard from './pages/CustomerDashboard';
import JainPromisePage from './pages/JainPromisePage';
import HowItWorksPage from './pages/HowItWorksPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import FoodPartnersPage from './pages/FoodPartnersPage';
import BecomeVendorPage from './pages/BecomeVendorPage';
import BecomeDeliveryPartnerPage from './pages/BecomeDeliveryPartnerPage';
import FaqPage from './pages/FaqPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import CancellationPolicyPage from './pages/CancellationPolicyPage';
import RefundPolicyPage from './pages/RefundPolicyPage';
import ShippingPolicyPage from './pages/ShippingPolicyPage';

function ProtectedCustomerRoute({ children }) {
  const routeLoc = useLocation();
  const [, setAuthTick] = useState(0);

  useEffect(() => {
    const sync = () => setAuthTick((t) => t + 1);
    window.addEventListener('pjm_auth_changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pjm_auth_changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const token = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
  if (!token) {
    const redirectTarget = encodeURIComponent(`${routeLoc.pathname}${routeLoc.search}`);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }
  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <LocationProvider>
        <CartProvider>
          <BrowserRouter>
            <LanguagePopup />
            <CartDrawer />
            <KitchenConflictModal />
            <CartToast />
            <div className="min-h-screen flex flex-col justify-between bg-[#FFFAFA] w-full max-w-full overflow-x-hidden">
              <Header />
              <main className="flex-1 w-full max-w-full overflow-x-hidden">
                <ErrorBoundary>
                  <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/restaurants" element={<RestaurantsPage />} />
                  <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
                  <Route path="/explore" element={<RestaurantsPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedCustomerRoute>
                        <CheckoutPage />
                      </ProtectedCustomerRoute>
                    }
                  />
                  <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
                  <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
                  <Route path="/orders/:id/track" element={<OrderTrackingPage />} />
                  <Route path="/login" element={<CustomerLoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedCustomerRoute>
                        <CustomerDashboard />
                      </ProtectedCustomerRoute>
                    }
                  />
                  <Route path="/quality-promise" element={<JainPromisePage />} />
                  <Route path="/jain-promise" element={<JainPromisePage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/partners" element={<FoodPartnersPage />} />
                  <Route path="/become-vendor" element={<BecomeVendorPage />} />
                  <Route path="/become-delivery-partner" element={<BecomeDeliveryPartnerPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/cancellation-policy" element={<CancellationPolicyPage />} />
                  <Route path="/refund-policy" element={<RefundPolicyPage />} />
                  <Route path="/shipping-delivery-policy" element={<ShippingPolicyPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </ErrorBoundary>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </CartProvider>
      </LocationProvider>
    </LanguageProvider>
  );
}
