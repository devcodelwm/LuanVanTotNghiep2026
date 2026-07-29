import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { BookingProvider } from './context/BookingContext';
import { ToastProvider } from './context/ToastContext';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import RoomDetail from './pages/RoomDetail';
import Login from './pages/Login';
import Profile from './pages/Profile';
import MyBookings from './pages/MyBookings';
import ManagerDashboard from './pages/ManagerDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
      <BookingProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Toàn bộ các route khác chạy trong MainLayout */}
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Home />} />
                <Route path="home" element={<Navigate to="/" replace />} />
                <Route path="login" element={<Login />} />
                <Route path="room/:id" element={<RoomDetail />} />
                
                {/* Protected Routes cho người dùng thường */}
                <Route 
                  path="profile" 
                  element={
                    <ProtectedRoute allowedRoles={['user', 'quanly', 'admin']}>
                      <Profile />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="bookings" 
                  element={
                    <ProtectedRoute allowedRoles={['user', 'quanly', 'admin']}>
                      <MyBookings />
                    </ProtectedRoute>
                  } 
                />

                {/* Protected Routes cho Quản lý & Admin */}
                <Route 
                  path="manager" 
                  element={
                    <ProtectedRoute allowedRoles={['quanly', 'admin']}>
                      <ManagerDashboard />
                    </ProtectedRoute>
                  } 
                />

                {/* Protected Routes chỉ dành cho Admin */}
                <Route 
                  path="admin" 
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
              </Route>

              {/* Bắt các link không hợp lệ và đưa về Trang chủ */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </BookingProvider>
  );
}
