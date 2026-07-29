import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import { syncApiCache } from './services/apiClient';

const Home = lazy(() => import('./pages/public/Home'));
const HomestayDetail = lazy(() => import('./pages/public/HomestayDetail'));
const Login = lazy(() => import('./pages/public/Login'));
const Profile = lazy(() => import('./pages/user/Profile'));
const MyBookings = lazy(() => import('./pages/user/MyBookings'));
const ManagerDashboard = lazy(() => import('./pages/manager/ManagerDashboard'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));
const Cart = lazy(() => import('./pages/user/Cart'));
const Checkout = lazy(() => import('./pages/user/Checkout'));
const PaymentResult = lazy(() => import('./pages/public/PaymentResult'));

const PageFallback = () => (
  <div className="min-h-screen bg-surface flex items-center justify-center text-sm font-bold text-on-surface-variant">
    {'\u0110ang t\u1ea3i...'}
  </div>
);

const ApiError = ({ onRetry }) => (
  <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
    <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 shadow-lg">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-error-container text-error">
        <span className="material-symbols-outlined">cloud_off</span>
      </div>
      <h1 className="text-lg font-bold text-on-surface">{'Kh\u00f4ng k\u1ebft n\u1ed1i \u0111\u01b0\u1ee3c backend Laravel'}</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        {'Frontend \u0111ang t\u1ea3i d\u1eef li\u1ec7u. Vui l\u00f2ng kh\u1edfi ch\u1ea1y backend v\u00e0 th\u1eed l\u1ea1i.'}
      </p>
      <button type="button" onClick={onRetry} className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary">
        {'Th\u1eed l\u1ea1i'}
      </button>
    </div>
  </div>
);

const ApiBootstrap = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [apiError, setApiError] = useState(null);

  useEffect(() => {
    let mounted = true;
    syncApiCache()
      .then(() => { if (mounted) setApiError(null); })
      .catch((error) => { console.warn('Could not sync Laravel API cache:', error); if (mounted) setApiError(error); })
      .finally(() => { if (mounted) setIsReady(true); });
    return () => { mounted = false; };
  }, []);

  if (!isReady) return <PageFallback />;
  if (apiError) return <ApiError onRetry={() => window.location.reload()} />;
  return children;
};

const LegacyRoomRedirect = () => {
  const { id } = useParams();
  const location = useLocation();
  return <Navigate to={`/homestay/${id || ''}${location.search || ''}`} replace />;
};

function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <CartProvider>
          <ApiBootstrap>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />
                  <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="/bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
                  <Route path="/room/:id" element={<LegacyRoomRedirect />} />
                  <Route path="/homestay/:id" element={<HomestayDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/payment/result" element={<PaymentResult />} />
                  <Route path="/manager" element={<ProtectedRoute allowedRoles={['manager', 'admin']}><ManagerDashboard /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ApiBootstrap>
        </CartProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}

export default App;
