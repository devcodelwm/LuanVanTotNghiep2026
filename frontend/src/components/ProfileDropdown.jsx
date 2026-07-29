import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import { useNotification } from '../contexts/useNotification';

const ProfileDropdown = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { isLoggedIn, userRole, logout } = useAuth();
  const { showToast } = useNotification();

  if (!isOpen) return null;

  return (
    <div className="fixed right-4 top-[96px] w-[min(360px,calc(100vw-32px))] bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant py-2 z-[120] animate-scaleUp text-left overflow-hidden">
      {isLoggedIn ? (
        <>
          <Link
            className="flex items-center gap-3 px-4 py-3 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
            to="/profile"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">person</span>
            <span>Thông tin cá nhân</span>
          </Link>

          {(userRole === 'admin' || userRole === 'manager') && (
            <Link
              className="flex items-center gap-3 px-4 py-3 text-sm text-primary hover:bg-surface-container-low transition-colors font-bold"
              to={userRole === 'admin' ? '/admin' : '/manager'}
              onClick={onClose}
            >
              <span className="material-symbols-outlined text-[18px]">{userRole === 'admin' ? 'admin_panel_settings' : 'verified_user'}</span>
              <span>{userRole === 'admin' ? 'Quản trị hệ thống' : 'Quản lý Homer'}</span>
            </Link>
          )}

          <hr className="border-outline-variant my-1" />
          <Link
            className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
            to="/bookings"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            <span>Đơn đặt căn của tôi</span>
          </Link>
          <Link
            className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
            to="/?view=favorites"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">favorite</span>
            <span>Danh sách yêu thích</span>
          </Link>

          <hr className="border-outline-variant my-1" />
          <div
            onClick={() => {
              logout();
              onClose();
              showToast('Đăng xuất thành công!');
              navigate('/');
            }}
            className="flex items-center gap-3 px-4 py-3 text-sm text-primary hover:bg-surface-container-low transition-colors font-bold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Đăng xuất</span>
          </div>
        </>
      ) : (
        <>
          <Link
            className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
            to="/login"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">login</span>
            <span>Đăng nhập</span>
          </Link>
          <Link
            className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
            to="/login?tab=register"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>Đăng ký thành viên</span>
          </Link>
        </>
      )}
    </div>
  );
};

export default ProfileDropdown;
