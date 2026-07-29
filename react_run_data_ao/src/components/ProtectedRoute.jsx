import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, isLoggedIn } = useAuth();

  // Đợi khởi tạo auth state
  const isAuthSaved = localStorage.getItem('isLoggedIn') === 'true' || sessionStorage.getItem('isLoggedIn') === 'true';
  const isInitializing = isAuthSaved && !currentUser;

  if (isInitializing) {
    return (
      <div class="flex items-center justify-center min-h-screen bg-background">
        <div class="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background px-4">
        <span className="material-symbols-outlined text-error text-[64px] mb-4">gpp_bad</span>
        <h1 className="text-2xl font-bold text-on-surface mb-2">Quyền truy cập bị từ chối</h1>
        <p className="text-on-surface-variant text-center max-w-md mb-6">
          Bạn không có quyền truy cập vào trang này. Vui lòng liên hệ với quản trị viên nếu bạn tin rằng đây là một lỗi.
        </p>
        <a href="/" className="px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl hover:bg-primary-container transition-colors">
          Quay lại trang chủ
        </a>
      </div>
    );
  }

  return children;
}
