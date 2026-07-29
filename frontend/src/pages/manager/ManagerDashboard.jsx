import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useNotification } from '../../contexts/useNotification';
import CalendarMonth from '../../components/calendar/CalendarMonth';
import DashboardLayout from './DashboardLayout';
import ManagerBookingDetailsModal from './components/BookingDetailsModal';
import ManagerBookingEditModal from './components/BookingEditModal';
import ManagerCouponModal from './components/CouponModal';
import ManagerHolidayModal from './components/HolidayModal';
import ManagerMaintenanceModal from './components/MaintenanceModal';
import ManagerRoomModal from './components/RoomModal';
import ManagerRoomTypeModal from './components/RoomTypeModal';
import ManagerApprovals from './tabs/Approvals';
import ManagerCouponList from './tabs/CouponList';
import ManagerHolidayList from './tabs/HolidayList';
import ManagerOnsiteBooking from './tabs/OnsiteBooking';
import ManagerPriceConfig from './tabs/PriceConfig';
import ManagerReviewList from './tabs/ReviewList';
import ManagerRoomList from './tabs/RoomList';
import ManagerStatistics from '../admin/tabs/Statistics';
import ManagerTypeList from './tabs/TypeList';
import ManagerUserManagement from './tabs/UserManagement';
import useManagerFilters from './hooks/useManagerFilters';
import useOnsiteBooking from './hooks/useOnsiteBooking';
import {
  baseService,
  bookingService,
  couponService,
  holidayService,
  homestayCanService,
  homestayTypeService,
  maintenanceService,
  pricingService,
  reviewService,
  userService
} from '../../services';
import { isUnavailableBookingStatus } from '../../services/availability.js';

const MANAGER_TABS = new Set([
  'rooms',
  'types',
  'holidays',
  'price_config',
  'approvals',
  'onsite_booking',
  'coupons',
  'reviews'
]);

const ADMIN_WORKSPACE_TABS = new Set([...MANAGER_TABS, 'users', 'stats']);

const isCancellationWithoutRefund = (status) => {
  const text = String(status || '').toLowerCase();
  return text.includes('không hoàn cọc') || text.includes('khong hoan coc') || text.includes('not_refunded');
};

const formatVietnamDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date).replace(',', '');
};

const getAllowedWorkspaceTab = (tabName, role) => {
  const requestedTab = tabName || 'rooms';
  const allowedTabs = role === 'admin' ? ADMIN_WORKSPACE_TABS : MANAGER_TABS;
  return allowedTabs.has(requestedTab) ? requestedTab : 'rooms';
};

const isBookingEditLocked = (booking) => {
  const status = String(booking?.status || '').toLowerCase();
  return status.includes('hoàn thành') || status.includes('hoan thanh')
    || status.includes('hủy') || status.includes('huy') || status.includes('cancel');
};

const ManagerDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoggedIn, userRole, userEmail } = useAuth();
  const { showToast } = useNotification();

  // Workspace current tab state: 'rooms' | 'types' | 'holidays' | 'price_config' | 'approvals' | 'onsite_booking' | 'coupons' | 'reviews' | 'users' | 'stats'
  const [activeTab, setActiveTab] = useState('rooms');

  // Sidebar mobile drawer state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- Core Lists States ---
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [monthlyPriceAdjustments, setMonthlyPriceAdjustments] = useState({});
  const [holidays, setHolidays] = useState([]);
  const [maintenances, setMaintenances] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [coupons, setCoupons] = useState([]);

  // --- Admin-only States (users & stats) ---
  const [users, setUsers] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [isOnsiteCalendarExpanded, setIsOnsiteCalendarExpanded] = useState(true);

  const {
    roomQuery, setRoomQuery, typeQuery, setTypeQuery, holidayQuery, setHolidayQuery,
    bookingQuery, setBookingQuery, bookingStatusFilter, setBookingStatusFilter,
    couponQuery, setCouponQuery, reviewQuery, setReviewQuery,
    reviewStarFilter, setReviewStarFilter, reviewImageFilter, setReviewImageFilter,
    filteredRooms, filteredTypes, filteredHolidays, filteredBookings, filteredCoupons, filteredReviews
  } = useManagerFilters({ rooms, roomTypes, holidays, bookings, coupons, reviews });
  // --- Modal States ---
  // 1. Room form modal
  const [roomModal, setRoomModal] = useState({ show: false, mode: 'create', data: { id: null, loai_homestay_id: '', ten_can: '', trang_thai: 'hoat_dong', images: [], imageFiles: [] } });
  
  // 2. Room Type form modal
  const [typeModal, setTypeModal] = useState({
    show: false,
    mode: 'create',
    data: {
      id: null,
      name: '',
      price: '',
      maxGuests: '',
      description: '',
      image: '',
      icon: 'hotel',
      area: '',
      bedrooms: '',
      bathrooms: '',
      amenities: [],
      gia_tri_phu_thu_cuoi_tuan: 0,
      gia_tri_phu_thu_ngay_le: 0
    }
  });

  // 3. Holiday form modal
  const [holidayModal, setHolidayModal] = useState({ show: false, mode: 'create', data: { id: null, ten_ngay_le: '', ngay_bat_dau: null, ngay_ket_thuc: null, lap_lai_hang_nam: 1, ghi_chu: '', calBaseDate: new Date(), hoverDate: null } });

  // 4. Coupon form modal
  const [couponModal, setCouponModal] = useState({ show: false, mode: 'create', data: { code: '', type: 'phan_tram', discount: '', minPrice: '', maxDiscount: '', ngay_bat_dau: '', ngay_ket_thuc: '', gioi_han_su_dung: '' } });

  // 5. Booking details modal
  const [bookingDetailsModal, setBookingDetailsModal] = useState({ show: false, data: null });

  // 5.5 Booking edit modal
  const [bookingEditModal, setBookingEditModal] = useState({ show: false, data: null });

  // 6. Maintenance list modal
  const [maintenanceModal, setMaintenanceModal] = useState({ show: false, canData: null, list: [], form: { id: null, ngay_bat_dau: '', ngay_ket_thuc: '', ly_do: '', trang_thai: 'dang_len_lich' } });

  // Custom Maintenance Calendar States
  const [maintCalOpen, setMaintCalOpen] = useState(false);
  const maintCalRef = useRef(null);
  const [maintCalBaseDate, setMaintCalBaseDate] = useState(new Date());
  const [maintHoveredDate, setMaintHoveredDate] = useState(null);

  const {
    booking: onsiteBooking,
    setBooking: setOnsiteBooking,
    isSubmitting: isOnsiteSubmitting,
    availableRooms: onsiteAvailableCans,
    handleEmailBlur: handleOnsiteEmailBlur,
    addRoom: handleAddOnsiteCan,
    save: handleOnsiteSave
  } = useOnsiteBooking({
    activeTab,
    coupons,
    roomTypes,
    showToast,
    onCreated: (savedBooking) => setBookings((current) => [
      savedBooking,
      ...current.filter((booking) => booking.code !== savedBooking.code)
    ]),
    onCompleted: () => {
      handleTabSwitch('approvals');
      bookingService.loadAllBookingsFromApi().then(setBookings).catch(() => {});
    }
  });

  // Close calendar if click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (maintCalRef.current && !maintCalRef.current.contains(e.target)) {
        setMaintCalOpen(false);
      }
    };
    if (maintCalOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [maintCalOpen]);

  // Load tab from URL params on startup
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    setActiveTab(getAllowedWorkspaceTab(tabParam, userRole));
  }, [searchParams, userRole]);

  // Fetch all listings data
  const loadWorkspaceData = useCallback(() => {
    baseService.ensureInitialized();
    setRooms(homestayCanService.getPhysicalRooms());
    homestayCanService.loadAllCansFromApi()
      .then(setRooms)
      .catch((error) => {
        console.warn('Could not load all homestay units:', error);
      });
    setRoomTypes(homestayTypeService.getLoaiHomestays());
    setMonthlyPriceAdjustments(pricingService.getMonthlyPriceAdjustments());
    setHolidays(holidayService.getHolidays());
    setMaintenances(maintenanceService.getMaintenances());
    if (userRole === 'manager' || userRole === 'admin') {
      setBookings(bookingService.getBookings());
      bookingService.loadAllBookingsFromApi()
        .then(setBookings)
        .catch((error) => {
          console.warn('Could not load booking approvals:', error);
          showToast('Không thể tải danh sách đơn đặt phòng!', 'error');
        });
    } else {
      setBookings([]);
    }
    
    // Reviews list
    setReviews(reviewService.getReviews());
    reviewService.loadReviewsFromApi()
      .then(setReviews)
      .catch(() => {});

    // Coupons list
    setCoupons(couponService.getCoupons());
  }, [userRole, showToast]);

  const saveUserBookingsAndRefresh = async (email, nextBookings) => {
    const savePromise = bookingService.saveUserBookingsWithApi(email, nextBookings);
    setBookings(bookingService.getBookings());
    const savedBookings = await savePromise;
    setBookings(bookingService.getBookings());
    return savedBookings;
  };

  const findBookingIndex = (userBookings, index, code) => {
    if (code) {
      const indexByCode = userBookings.findIndex((booking) => String(booking?.code) === String(code));
      if (indexByCode >= 0) return indexByCode;
    }
    return Number(index);
  };

  const bookingEmailKey = (email) => String(email || '').trim().toLowerCase();

  const getEditableUserBookings = (email, code) => {
    const cachedBookings = bookingService.getUserBookings(email);
    const hasCachedTarget = !code || cachedBookings.some((booking) => String(booking?.code) === String(code));
    if (cachedBookings.length && hasCachedTarget) return cachedBookings;

    const targetEmail = bookingEmailKey(email);
    const visibleBookings = bookings.filter((booking) => (
      bookingEmailKey(booking?.userEmail || booking?.customerEmail) === targetEmail
    ));

    return visibleBookings.length ? visibleBookings : cachedBookings;
  };

  useEffect(() => {
    if (isLoggedIn && (userRole === 'manager' || userRole === 'admin')) {
      loadWorkspaceData();
    }
  }, [isLoggedIn, userRole, loadWorkspaceData]);

  // Load admin-only users data (only for admin)
  const loadAdminData = () => {
    baseService.ensureInitialized();
    userService.refreshUsersFromApi()
      .then(setUsers)
      .catch((error) => {
        console.warn('Could not load users from SQL:', error);
        showToast('Không thể tải danh sách tài khoản từ SQL!', 'error');
      });

    // Gather bookings across ALL users for stats (already in bookings state via loadWorkspaceData)
  };

  useEffect(() => {
    if (isLoggedIn && userRole === 'admin') {
      loadAdminData();
    }
  }, [isLoggedIn, userRole, showToast]);

  // Admin: Change User Role
  const handleUserRoleChange = async (email, newRole) => {
    const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx !== -1) {
      try {
        const savedUser = await userService.setUserRole(users[idx].id, newRole);
        setUsers(current => current.map(user => (
          String(user.id) === String(savedUser.id) ? { ...user, ...savedUser } : user
        )));
        showToast(`Đã thay đổi vai trò tài khoản ${email} thành "${newRole}"!`);
      } catch (error) {
        console.warn('Could not update user role:', error);
        showToast('Không thể lưu thay đổi vai trò xuống SQL!', 'error');
      }
    }
  };

  // Admin: Toggle Lock User
  const handleToggleLockUser = async (email) => {
    let usersList = [...users];
    const idx = usersList.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx !== -1) {
      const nextLocked = !usersList[idx].isLocked;
      try {
        const savedUser = await userService.setUserLocked(usersList[idx].id, nextLocked);
        setUsers(current => current.map(user => (
          String(user.id) === String(savedUser.id) ? { ...user, ...savedUser } : user
        )));
        showToast(`Đã ${nextLocked ? 'khóa' : 'mở khóa'} tài khoản ${email} thành công!`);
      } catch (error) {
        console.warn('Could not update user lock state:', error);
        showToast('Không thể lưu trạng thái khóa xuống SQL!', 'error');
      }
    }
  };

  // Admin: Add new user
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password, role } = addForm;

    if (!name.trim() || !email.trim() || !password.trim()) {
      showToast('Vui lòng điền đầy đủ các thông tin!', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Mật khẩu tối thiểu cần từ 6 ký tự trở lên!', 'error');
      return;
    }

    let usersList = [...users];
    if (usersList.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      showToast('Địa chỉ email này đã được sử dụng!', 'error');
      return;
    }

    const newUser = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim(),
      role,
      isLocked: false
    };

    usersList.push(newUser);
    try {
      const savedUsers = await userService.saveUsers(usersList);
      const freshUsers = await userService.refreshUsersFromApi();
      setUsers(Array.isArray(freshUsers) && freshUsers.length > 0 ? freshUsers : savedUsers);
    } catch (error) {
      console.warn('Could not create user:', error);
      showToast('Không thể tạo tài khoản mới xuống SQL!', 'error');
      return;
    }

    setAddForm({ name: '', email: '', password: '', role: 'user' });
    setIsAddUserOpen(false);
    showToast('Đã thêm tài khoản thành viên mới thành công!');
  };

  // Admin: Filtered users list
  const filteredUsers = useMemo(() => {
    return users.filter(u =>
      String(u.name || '').toLowerCase().includes(userQuery.toLowerCase()) ||
      String(u.email || '').toLowerCase().includes(userQuery.toLowerCase())
    );
  }, [users, userQuery]);

  // Admin: Statistics from all bookings
  const adminStats = useMemo(() => {
    const totalBookings = bookings.length;
    const confirmedCount = bookings.filter(b => b.status === 'Đã xác nhận').length;
    const completedCount = bookings.filter(b => b.status === 'Hoàn thành').length;
    const cancelledCount = bookings.filter(b => b.status.includes('Đã hủy')).length;

    const totalRevenue = bookings.reduce((sum, b) => {
      if (b.status === 'Đã xác nhận' || b.status === 'Hoàn thành') return sum + Number(b.totalPrice || 0);
      if (isCancellationWithoutRefund(b.status)) return sum + Number(b.depositPaid || 0);
      return sum;
    }, 0);

    const totalDeposit = bookings
      .filter(b => b.status === 'Đã xác nhận')
      .reduce((sum, b) => sum + (b.depositPaid || 0), 0);

    const roomPerformance = roomTypes.map(r => {
      const roomBookings = bookings.filter(b => {
        if (b.roomId === r.id) return true;
        const details = b.chi_tiet_don_dat || [];
        return details.some(ct => ct.loai_homestay_id === r.id);
      });
      const confirmedBookings = roomBookings.filter(b => b.status === 'Đã xác nhận' || b.status === 'Hoàn thành');
      const revenue = confirmedBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
      return {
        id: r.id,
        name: r.name,
        price: r.price,
        totalCount: roomBookings.length,
        confirmedCount: confirmedBookings.length,
        revenue
      };
    });

    const maxRevenue = Math.max(...roomPerformance.map(rp => rp.revenue), 1);

    return {
      totalBookings, confirmedCount, completedCount, cancelledCount,
      totalRevenue, totalDeposit, roomPerformance, maxRevenue
    };
  }, [bookings, roomTypes]);

  // Maintenance Calendar Render Logic
  const renderMaintCalendarMonth = (monthOffset = 0) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const monthLabels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    const canId = maintenanceModal.canData ? maintenanceModal.canData.id : null;
    const bookedSet = new Set();
    const maintenanceSet = new Set();
    const maintenanceEdgeSet = new Set();

    if (canId) {
      bookings.forEach(b => {
        if (isUnavailableBookingStatus(b.status)) return;
        if ((b.chi_tiet_don_dat || []).some(ct => String(ct.can_homestay_id) === String(canId))) {
          const temp = new Date(b.checkIn || b.checkin);
          const end = new Date(b.checkOut || b.checkout);
          temp.setHours(0,0,0,0); end.setHours(0,0,0,0);
          while (temp < end) {
            bookedSet.add(temp.toDateString());
            temp.setDate(temp.getDate() + 1);
          }
        }
      });
      maintenances.forEach(m => {
        if (String(m.can_homestay_id) === String(canId) && String(m.id) !== String(maintenanceModal.form.id)) {
          const temp = toEditLocalDate(m.ngay_bat_dau);
          const end = toEditLocalDate(m.ngay_ket_thuc);
          if (!temp || !end) return;
          maintenanceEdgeSet.add(temp.toDateString());
          maintenanceEdgeSet.add(end.toDateString());
          while (temp <= end) {
            maintenanceSet.add(temp.toDateString());
            temp.setDate(temp.getDate() + 1);
          }
        }
      });
    }

    const checkInDate = toEditLocalDate(maintenanceModal.form.ngay_bat_dau);
    const checkOutDate = toEditLocalDate(maintenanceModal.form.ngay_ket_thuc);

    const handleMaintDateClick = (date) => {
      const timeVal = date.getTime();
      const ds = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

      if (checkInDate && timeVal === checkInDate.getTime()) {
        setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_bat_dau: '', ngay_ket_thuc: '' } }));
        setMaintHoveredDate(null);
        setMaintCalOpen(true);
        return;
      }

      if (checkOutDate && timeVal === checkOutDate.getTime()) {
        setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_bat_dau: '', ngay_ket_thuc: '' } }));
        setMaintHoveredDate(null);
        setMaintCalOpen(true);
        return;
      }

      if (checkInDate && checkOutDate) {
        setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_bat_dau: ds, ngay_ket_thuc: '' } }));
        setMaintHoveredDate(null);
        setMaintCalOpen(true);
        return;
      }

      if (checkInDate && !checkOutDate) {
        if (timeVal < checkInDate.getTime()) {
          setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_bat_dau: ds, ngay_ket_thuc: '' } }));
        } else {
          let blocked = false;
          const temp = new Date(checkInDate);
          while (temp < date) {
            if (bookedSet.has(temp.toDateString()) || maintenanceSet.has(temp.toDateString())) {
              blocked = true;
              break;
            }
            temp.setDate(temp.getDate() + 1);
          }

          if (blocked) return;

          const diffNights = Math.round((date.getTime() - checkInDate.getTime()) / 86400000);
          if (diffNights < 1) return;

          setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_ket_thuc: ds } }));
          setMaintCalOpen(false);
        }
        setMaintHoveredDate(null);
        return;
      }

      setMaintenanceModal(prev => ({ ...prev, form: { ...prev.form, ngay_bat_dau: ds, ngay_ket_thuc: '' } }));
      setMaintHoveredDate(null);
      setMaintCalOpen(true);
    };

    const getMaintDayState = (date) => {
      const timeVal = date.getTime();
      const isPast = timeVal < today.getTime();
      const isOccupiedNight = bookedSet.has(date.toDateString()) || maintenanceSet.has(date.toDateString());

      let isSelectable = true;
      if (isPast) {
        isSelectable = false;
      } else if (checkInDate && !checkOutDate) {
        if (timeVal <= checkInDate.getTime()) {
          isSelectable = timeVal === checkInDate.getTime();
        } else {
          let blocked = false;
          const temp = new Date(checkInDate);
          while (temp.getTime() < timeVal) {
            if (bookedSet.has(temp.toDateString()) || maintenanceSet.has(temp.toDateString())) {
              blocked = true;
              break;
            }
            temp.setDate(temp.getDate() + 1);
          }
          isSelectable = !blocked;
        }
      } else if (isOccupiedNight) {
        isSelectable = false;
      }

      let className = 'cart-cal-day-btn ';
      const isCheckIn = checkInDate && timeVal === checkInDate.getTime();
      const isCheckOut = checkOutDate && timeVal === checkOutDate.getTime();
      const inRange = checkInDate && checkOutDate && timeVal > checkInDate.getTime() && timeVal < checkOutDate.getTime();
      const hovered = checkInDate && !checkOutDate && maintHoveredDate && timeVal > checkInDate.getTime() && timeVal <= maintHoveredDate.getTime();

      if (isCheckIn || isCheckOut) {
        className += 'maintenance-selected';
      } else if (inRange || hovered) {
        className += 'maintenance-range';
      } else if (!isSelectable) {
        if (isPast) {
          className += 'disabled opacity-30 text-on-surface-variant cursor-not-allowed pointer-events-none';
        } else if (bookedSet.has(date.toDateString())) {
          className += 'disabled booked-date cursor-not-allowed pointer-events-none';
        } else if (maintenanceSet.has(date.toDateString())) {
          className += `disabled ${maintenanceEdgeSet.has(date.toDateString()) ? 'maintenance-edge-date' : 'maintenance-date'} cursor-not-allowed pointer-events-none`;
        } else {
          className += 'disabled opacity-30 text-on-surface-variant cursor-not-allowed pointer-events-none';
        }
      } else {
        className += 'text-on-surface hover:bg-surface-container';
      }

      return { className, disabled: !isSelectable, selectable: isSelectable };
    };

    if (checkInDate && checkOutDate && !maintCalOpen) {
      return (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2">
          <div className="text-xs font-bold text-on-surface">
            {formatVietnamDateTime(maintenanceModal.form.ngay_bat_dau)} <span className="px-1 text-primary">→</span> {formatVietnamDateTime(maintenanceModal.form.ngay_ket_thuc)}
          </div>
          <button type="button" onClick={() => setMaintCalOpen(true)} className="shrink-0 text-xs font-bold text-primary hover:underline">
            Thay đổi ngày
          </button>
        </div>
      );
    }

    return (
      <div className="flex-1 w-full select-none text-left">
        <CalendarMonth
          baseDate={maintCalBaseDate}
          monthOffset={monthOffset}
          monthLabels={monthLabels}
          showNavigation
          onPreviousMonth={(e) => { e?.preventDefault?.(); setMaintCalBaseDate(new Date(maintCalBaseDate.getFullYear(), maintCalBaseDate.getMonth() - 1, 1)); }}
          onNextMonth={(e) => { e?.preventDefault?.(); setMaintCalBaseDate(new Date(maintCalBaseDate.getFullYear(), maintCalBaseDate.getMonth() + 1, 1)); }}
          getDayState={getMaintDayState}
          onDayClick={handleMaintDateClick}
          onDayMouseEnter={(date) => checkInDate && !checkOutDate && getMaintDayState(date).selectable && setMaintHoveredDate(date)}
          onDayMouseLeave={() => setMaintHoveredDate(null)}
          rootClassName="w-full"
          headerClassName="text-center font-bold text-sm text-on-surface mb-3 flex items-center justify-between"
          monthLabelClassName="font-bold"
          weekdaysClassName="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2"
          gridClassName="grid grid-cols-7 gap-y-1 text-center"
          spacerClassName=""
        />
        {(checkInDate || checkOutDate) && (
          <button
            type="button"
            onClick={() => {
              setMaintenanceModal(prev => ({
                ...prev,
                form: { ...prev.form, ngay_bat_dau: '', ngay_ket_thuc: '' }
              }));
              setMaintHoveredDate(null);
              setMaintCalOpen(true);
            }}
            className="mt-3 text-xs font-semibold text-primary hover:underline w-full text-center"
          >
            Xóa ngày đã chọn
          </button>
        )}
      </div>
    );
  };
  // Sync tab helper
  const handleTabSwitch = (tabName) => {
    const nextTab = getAllowedWorkspaceTab(tabName, userRole);
    setActiveTab(nextTab);
    setIsSidebarOpen(false);
    setIsAddUserOpen(false);
    setSearchParams({ tab: nextTab });
  };

  // --- ACTIONS FOR 1. PHYSICAL ROOMS (can_homestay) ---
  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const currentImages = roomModal.data.images || [];
    const availableSlots = Math.max(0, 10 - currentImages.length);
    if (availableSlots === 0) {
      showToast('Mỗi căn chỉ được tối đa 10 ảnh.', 'error');
      e.target.value = '';
      return;
    }

    const acceptedFiles = [];
    files.slice(0, availableSlots).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        showToast(`Tệp ${file.name} không phải là ảnh.`, 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(`Ảnh ${file.name} vượt quá 5MB.`, 'error');
        return;
      }

      acceptedFiles.push({
        file,
        preview: URL.createObjectURL(file)
      });
    });

    if (files.length > availableSlots) {
      showToast('Chỉ giữ tối đa 10 ảnh cho mỗi căn.', 'error');
    }

    if (acceptedFiles.length) {
      setRoomModal((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          images: [...(prev.data.images || []), ...acceptedFiles.map((item) => item.preview)],
          imageFiles: [...(prev.data.imageFiles || []), ...acceptedFiles]
        }
      }));
    }
    e.target.value = '';
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    const { id, loai_homestay_id, ten_can, trang_thai, images = [], imageFiles = [] } = roomModal.data;

    if (!loai_homestay_id || !ten_can.trim()) {
      showToast('Vui lòng điền đủ Tên căn và Loại homestay!', 'error');
      return;
    }

    const payload = {
      id: id || undefined,
      loai_homestay_id: Number(loai_homestay_id),
      ten_can: ten_can.trim(),
      trang_thai,
      images: images.filter((img) => typeof img === 'string' && img.trim() !== ''),
      imageFiles
    };

    // Check duplicate name
    const existing = rooms.find(r => r.ten_can === payload.ten_can && String(r.id) !== String(payload.id));
    if (existing) {
      showToast('Tên căn homestay này đã tồn tại!', 'error');
      return;
    }

    try {
      await homestayCanService.savePhysicalRoom(payload);
      const updatedRooms = await homestayCanService.loadAllCansFromApi();
      setRooms(updatedRooms);
      imageFiles.forEach((item) => {
        if (item?.preview?.startsWith('blob:')) URL.revokeObjectURL(item.preview);
      });
      setRoomModal({ show: false, mode: 'create', data: { id: null, loai_homestay_id: '', ten_can: '', trang_thai: 'hoat_dong', images: [], imageFiles: [] } });
      loadWorkspaceData();
      showToast(id ? 'Đã cập nhật căn homestay thành công!' : 'Đã lưu thông tin căn homestay thành công!');
    } catch (error) {
      console.warn('Could not save can_homestay to SQL:', error);
      showToast('Không thể lưu căn homestay xuống SQL!', 'error');
    }
  };

  const handleDeleteRoom = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa căn homestay này?')) return;
    try {
      await homestayCanService.deletePhysicalRoom(id);

      setRooms(homestayCanService.getPhysicalRooms());
      setRoomTypes(homestayTypeService.getLoaiHomestays());
      loadWorkspaceData();
      showToast('Đã xóa căn homestay thành công!');
    } catch (error) {
      console.warn('Could not delete can_homestay from SQL:', error);
      showToast(error?.message || 'Không thể xóa căn homestay vì còn ràng buộc dữ liệu!', 'error');
    }
  };

  // --- ACTIONS FOR 2. ROOM TYPES (loai_homestay) ---
  const handleSaveRoomType = async (e) => {
    e.preventDefault();
    const { id, name, price, maxGuests, description, image, area, bedrooms, bathrooms, amenities } = typeModal.data;
    
    if (
      !String(name || '').trim() ||
      !price ||
      Number(maxGuests) < 1 ||
      Number(area) < 1 ||
      bedrooms === '' ||
      bathrooms === '' ||
      Number(bedrooms) < 0 ||
      Number(bathrooms) < 0 ||
      !String(description || '').trim()
    ) {
      showToast('Vui lòng nhập đầy đủ các trường bắt buộc!', 'error');
      return;
    }

    const payload = {
      id: id || undefined,
      name: String(name).trim(),
      price: Number(price),
      maxGuests: Number(maxGuests),
      description: String(description).trim(),
      icon: typeModal.data.icon || 'hotel',
      image: image ? String(image).trim() : '',
      area: Number(area),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      amenities: Array.isArray(amenities) ? amenities : [],
      trang_thai: 'hoat_dong'
    };

    try {
      await homestayTypeService.saveLoaiHomestay(payload);
      const updatedTypes = await homestayTypeService.loadLoaiHomestaysFromApi();
      setRoomTypes(updatedTypes);
      setTypeModal({ show: false, mode: 'create', data: {} });
      loadWorkspaceData();
      showToast(id ? 'Đã cập nhật loại homestay thành công!' : 'Đã lưu thông tin loại homestay thành công!');
    } catch (error) {
      console.warn('Could not save loai_homestay to SQL:', error);
      showToast('Không thể lưu loại homestay xuống SQL!', 'error');
    }
  };

  const handleDeleteRoomType = async (id) => {
    const linkedRooms = rooms.filter(room => String(room.loai_homestay_id) === String(id));
    if (linkedRooms.length > 0) {
      showToast(`Loại homestay này còn ${linkedRooms.length} căn ràng buộc, không được xóa!`, 'error');
      return;
    }

    if (!window.confirm('Bạn có chắc chắn muốn xóa loại homestay này?')) return;

    try {
      await homestayTypeService.deleteLoaiHomestay(id);
      const updatedTypes = await homestayTypeService.loadLoaiHomestaysFromApi();
      setRoomTypes(updatedTypes);
      loadWorkspaceData();
      showToast('Đã xóa loại homestay thành công!');
    } catch (error) {
      console.warn('Could not delete loai_homestay from SQL:', error);
      showToast('Không thể xóa loại homestay. Loại này có thể còn căn ràng buộc!', 'error');
    }
  };

  // --- ACTIONS FOR 3. HOLIDAYS (ngay_le) ---
  const handleSaveHoliday = (e) => {
    e.preventDefault();
    const { id, ten_ngay_le, ngay_bat_dau, ngay_ket_thuc, lap_lai_hang_nam, ghi_chu } = holidayModal.data;
    if (!ten_ngay_le.trim() || !ngay_bat_dau || !ngay_ket_thuc) {
      showToast('Vui lòng điền thông tin tên và chọn khoảng ngày lễ!', 'error');
      return;
    }

    const f = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

    const payload = {
      id: id || undefined,
      ten_ngay_le: ten_ngay_le.trim(),
      ngay_bat_dau: f(ngay_bat_dau),
      ngay_ket_thuc: f(ngay_ket_thuc),
      lap_lai_hang_nam: Number(lap_lai_hang_nam),
      ghi_chu: ghi_chu.trim()
    };

    holidayService.saveHoliday(payload);
    setHolidayModal({ show: false, mode: 'create', data: { id: null, ten_ngay_le: '', ngay_bat_dau: null, ngay_ket_thuc: null, lap_lai_hang_nam: 1, ghi_chu: '', calBaseDate: new Date(), hoverDate: null } });
    loadWorkspaceData();
    showToast('Đã lưu thông tin ngày lễ thành công!');
  };

  const handleDeleteHoliday = (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa ngày lễ này?')) return;
    holidayService.deleteHoliday(id);
    loadWorkspaceData();
    showToast('Đã xóa ngày lễ thành công!');
  };

  const handleOpenEditHoliday = (h) => {
    const parseStr = (str) => {
      if (!str) return null;
      const [y, m, d] = str.split('-');
      const dt = new Date(y, m - 1, d);
      dt.setHours(0,0,0,0);
      return dt;
    };
    
    let d1 = parseStr(h.ngay_bat_dau);
    let d2 = h.ngay_ket_thuc ? parseStr(h.ngay_ket_thuc) : d1;
    
    setHolidayModal({ 
      show: true, 
      mode: 'edit', 
      data: { 
        ...h, 
        ngay_bat_dau: d1, 
        ngay_ket_thuc: d2,
        calBaseDate: d1 || new Date(),
        hoverDate: null
      } 
    });
  };

  const handlePriceConfigChange = (typeId, field, value) => {
    setRoomTypes(current => current.map(type => (
      String(type.id) === String(typeId) ? { ...type, [field]: value } : type
    )));
  };

  const handleMonthlyPriceConfigChange = (month, value) => {
    setMonthlyPriceAdjustments(current => ({
      ...current,
      [month]: value
    }));
  };

  const handleSavePriceConfig = async (type) => {
    const weekendSurcharge = Number(type.gia_tri_phu_thu_cuoi_tuan || 0);
    const holidaySurcharge = Number(type.gia_tri_phu_thu_ngay_le || 0);

    if (
      Number.isNaN(weekendSurcharge) ||
      Number.isNaN(holidaySurcharge) ||
      weekendSurcharge < 0 ||
      holidaySurcharge < 0 ||
      weekendSurcharge > 100 ||
      holidaySurcharge > 100
    ) {
      showToast('Phụ thu phải nằm trong khoảng từ 0% đến 100%!', 'error');
      return;
    }

    try {
      await homestayTypeService.saveLoaiHomestay({
        ...type,
        area: Number(type.area ?? type.dien_tich) || 0,
        bedrooms: Number(type.bedrooms ?? type.so_phong_ngu) || 1,
        bathrooms: Number(type.bathrooms ?? type.so_phong_tam) || 1,
        gia_tri_phu_thu_cuoi_tuan: weekendSurcharge,
        gia_tri_phu_thu_ngay_le: holidaySurcharge
      });
      const updatedTypes = await homestayTypeService.loadLoaiHomestaysFromApi();
      setRoomTypes(updatedTypes);
      loadWorkspaceData();
      showToast('Đã lưu cấu hình giá thành công!');
    } catch (error) {
      console.warn('Could not save price config to SQL:', error);
      showToast('Không thể lưu cấu hình giá xuống SQL!', 'error');
    }
  };

  const handleSaveMonthlyPriceConfig = () => {
    const normalized = {};
    for (let month = 1; month <= 12; month += 1) {
      normalized[month] = Number(monthlyPriceAdjustments[month] || 0);
    }

    if (Object.values(normalized).some(value => Number.isNaN(value))) {
      showToast('Tỷ lệ tăng/giảm theo tháng phải là số hợp lệ!', 'error');
      return;
    }

    pricingService.saveMonthlyPriceAdjustments(normalized);
    setMonthlyPriceAdjustments(pricingService.getMonthlyPriceAdjustments());
    showToast('Đã lưu cấu hình giá theo tháng thành công!');
  };

  // --- ACTIONS FOR 4. COUPONS (homer_coupons) ---
  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    const { code, type = 'phan_tram', discount, minPrice, maxDiscount, ngay_bat_dau, ngay_ket_thuc, gioi_han_su_dung } = couponModal.data;
    if (!code.trim() || !discount) {
      showToast('Vui lòng điền mã và giá trị giảm!', 'error');
      return;
    }

    if (type === 'phan_tram' && (Number(discount) < 1 || Number(discount) > 100)) {
      showToast('Mức giảm theo phần trăm phải từ 1% đến 100%!', 'error');
      return;
    }

    if (type === 'tien_mat' && Number(discount) < 1) {
      showToast('Số tiền giảm cố định phải lớn hơn hoặc bằng 1đ!', 'error');
      return;
    }

    if (type === 'phan_tram' && maxDiscount !== '' && Number(maxDiscount) < 1) {
      showToast('Mức giảm tối đa phải lớn hơn hoặc bằng 1đ!', 'error');
      return;
    }

    if (gioi_han_su_dung !== '' && (!Number.isInteger(Number(gioi_han_su_dung)) || Number(gioi_han_su_dung) < 1)) {
      showToast('Giới hạn số lần sử dụng phải là số nguyên từ 1 trở lên!', 'error');
      return;
    }

    const newCoupon = {
      code: code.trim().toUpperCase(),
      type,
      loai_giam_gia: type,
      discount: Number(discount),
      minPrice: Number(minPrice || 0),
      maxDiscount: Number(maxDiscount || 0),
      ngay_bat_dau: ngay_bat_dau || null,
      ngay_ket_thuc: ngay_ket_thuc || null,
      gioi_han_su_dung: gioi_han_su_dung ? Number(gioi_han_su_dung) : null
    };

    let list = [...coupons];
    const existingIdx = list.findIndex(c => c.code === newCoupon.code);
    if (existingIdx !== -1 && couponModal.mode === 'create') {
      showToast('Mã giảm giá này đã tồn tại!', 'error');
      return;
    }

    if (existingIdx !== -1) {
      list[existingIdx] = newCoupon;
    } else {
      list.push(newCoupon);
    }

    try {
      const savedCoupons = await couponService.saveCoupons(list);
      setCoupons(savedCoupons);
      setCouponModal({ show: false, mode: 'create', data: {} });
      showToast('Đã lưu mã giảm giá thành công!');
    } catch (error) {
      console.warn('Could not save coupon to SQL:', error);
      showToast('Không thể lưu mã giảm giá xuống SQL!', 'error');
    }
  };

  const handleDeleteCoupon = async (code) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mã giảm giá này?')) return;
    const targetCode = String(code || '').trim().toUpperCase();
    const list = coupons.filter(c => String(c.code || c.ma || '').trim().toUpperCase() !== targetCode);
    try {
      const savedCoupons = await couponService.saveCoupons(list);
      setCoupons(savedCoupons);
      showToast('Đã xóa mã giảm giá thành công!');
    } catch (error) {
      console.warn('Could not delete coupon from SQL:', error);
      showToast('Không thể xóa mã giảm giá khỏi SQL!', 'error');
    }
  };

  // --- ACTIONS FOR 5. BOOKING APPROVALS (approvals) ---
  const handleApproveCancelRequest = async (userEmail, index, code) => {
    const userBookings = bookingService.getUserBookings(userEmail);
    const targetIndex = findBookingIndex(userBookings, index, code);
    const b = userBookings[targetIndex];
    if (!b) return;

    const targetStatus = b.cancelTargetStatus || 'Đã hủy (Không hoàn cọc)';
    const refundText = targetStatus === 'Đã hủy (Hoàn cọc)'
      ? `hoàn cọc ${(typeof b.cancelRefundAmount === 'number' ? b.cancelRefundAmount : (b.depositPaid || 0)).toLocaleString('vi-VN')}đ`
      : 'không hoàn cọc';

    if (!window.confirm(`Xác nhận duyệt hủy đơn ${b.code || code}?\n\nSau khi duyệt, đơn sẽ chuyển sang trạng thái "${targetStatus}" (${refundText}) và hệ thống sẽ gửi email thông báo cho khách hàng.`)) {
      return;
    }

    showToast(`Đang duyệt hủy đơn ${b.code || code}...`);

    const nextBookings = [...userBookings];
    nextBookings[targetIndex] = {
      ...b,
      status: targetStatus
    };

    if (targetStatus === 'Đã hủy (Hoàn cọc)') {
      const refundAmt = typeof b.cancelRefundAmount === 'number' ? b.cancelRefundAmount : (b.depositPaid || 0);
      nextBookings[targetIndex].refundInfo = `Đã hoàn trả tiền cọc (${refundAmt.toLocaleString('vi-VN')}đ)`;
    } else {
      nextBookings[targetIndex].refundInfo = 'Đã hủy đơn phòng (Không hoàn cọc)';
    }

    // Clean keys
    delete nextBookings[targetIndex].cancelTargetStatus;
    delete nextBookings[targetIndex].cancelRefundEligible;
    delete nextBookings[targetIndex].cancelRefundAmount;
    delete nextBookings[targetIndex].cancelPolicyDays;

    try {
      await saveUserBookingsAndRefresh(userEmail, nextBookings);
      showToast(`Đã duyệt yêu cầu hủy đơn thành công sang "${targetStatus}"!`);
    } catch (error) {
      console.warn('Could not approve cancel request:', error);
      showToast('Không thể lưu trạng thái duyệt hủy xuống SQL!', 'error');
    }
  };

  const handleCancelBookingByHost = async (userEmail, index, code) => {
    const userBookings = bookingService.getUserBookings(userEmail);
    const targetIndex = findBookingIndex(userBookings, index, code);
    const b = userBookings[targetIndex];
    if (!b) return;

    if (!window.confirm('Chú ý: Hủy đơn chủ động bởi quản lý sẽ hoàn trả toàn bộ 100% tiền đặt cọc giữ chỗ của khách. Bạn có chắc chắn muốn hủy?')) return;

    const nextBookings = [...userBookings];
    nextBookings[targetIndex] = {
      ...b,
      status: 'Đã hủy (Hoàn cọc)',
      refundInfo: `Đã hoàn trả toàn bộ tiền cọc (${(b.depositPaid || 0).toLocaleString('vi-VN')}đ) do quản lý chủ động hủy đơn`
    };
    
    // Clean keys
    delete nextBookings[targetIndex].cancelTargetStatus;
    delete nextBookings[targetIndex].cancelRefundEligible;
    delete nextBookings[targetIndex].cancelRefundAmount;
    delete nextBookings[targetIndex].cancelPolicyDays;

    try {
      await saveUserBookingsAndRefresh(userEmail, nextBookings);
      showToast(`Đã chủ động hủy đơn hàng ${b.code} thành công!`);
    } catch (error) {
      console.warn('Could not cancel booking by host:', error);
      showToast('Không thể lưu trạng thái hủy đơn xuống SQL!', 'error');
    }
  };

  // --- HELPERS FOR EDIT BOOKING ---
  const toEditLocalDate = (value) => {
    if (!value) return null;
    if (value instanceof Date) {
      const d = new Date(value.getFullYear(), value.getMonth(), value.getDate());
      d.setHours(0,0,0,0);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const str = String(value);
    const dateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    let d;
    if (dateOnly) {
      d = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    } else {
      const parsed = new Date(str);
      if (Number.isNaN(parsed.getTime())) return null;
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(parsed);
      const year = Number(parts.find((part) => part.type === 'year')?.value);
      const month = Number(parts.find((part) => part.type === 'month')?.value);
      const day = Number(parts.find((part) => part.type === 'day')?.value);
      d = new Date(year, month - 1, day);
    }
    d.setHours(0,0,0,0);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const formatEditLocalDate = (value) => {
    const d = toEditLocalDate(value);
    if (!d) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const toEditStayDateTime = (value, type) => {
    const d = toEditLocalDate(value);
    if (!d) return null;
    d.setHours(type === 'checkout' ? 12 : 14, 0, 0, 0);
    return d;
  };
  const isCancelledEditBooking = (status) => {
    return isUnavailableBookingStatus(status);
  };
  const normalizeEditCanId = (value) => String(value ?? '').trim();
  const normalizeEditCanCode = (value) => String(value ?? '').trim().toUpperCase();

  const getEditableAvailableCans = (loaiId, editCheckIn, editCheckOut, b) => {
    const start = toEditStayDateTime(editCheckIn, 'checkin');
    const end = toEditStayDateTime(editCheckOut, 'checkout');
    if (!start || !end || end <= start) return [];

    const busyIds = new Set();
    const busyCodes = new Set();
    const addBusyDetail = (ct) => {
      if (!ct) return;
      const canId = ct.can_homestay_id ?? ct.canId ?? ct.id;
      if (normalizeEditCanId(canId)) busyIds.add(normalizeEditCanId(canId));
      if (normalizeEditCanCode(ct.ten_can || ct.tenCan)) busyCodes.add(normalizeEditCanCode(ct.ten_can || ct.tenCan));
    };

    bookings.forEach(bk => {
      if (isCancelledEditBooking(bk.status)) return;
      const bookingCode = bk.code || bk.ma_don;
      const currentCode = b.code || b.ma_don;
      if ((currentCode && bookingCode && String(bookingCode) === String(currentCode))
        || (bk.userEmail === b.userEmail && Number(bk.userBookingIndex) === Number(b.userBookingIndex))) return;
      const bkStart = toEditStayDateTime(bk.checkIn || bk.checkin, 'checkin');
      const bkEnd = toEditStayDateTime(bk.checkOut || bk.checkout, 'checkout');
      if (!bkStart || !bkEnd) return;
      if (start < bkEnd && end > bkStart) {
        (Array.isArray(bk.chi_tiet_don_dat) ? bk.chi_tiet_don_dat : [bk]).forEach(addBusyDetail);
      }
    });

    maintenances.forEach(m => {
      if (m.trang_thai === 'hoan_thanh') return;
      const mStart = toEditStayDateTime(m.ngay_bat_dau, 'checkin');
      const mEnd = toEditStayDateTime(m.ngay_ket_thuc, 'checkout');
      if (mStart && mEnd && start < mEnd && end > mStart) {
        busyIds.add(normalizeEditCanId(m.can_homestay_id));
      }
    });

    return rooms.filter(can =>
      String(can.loai_homestay_id) === String(loaiId) &&
      can.trang_thai === 'hoat_dong' &&
      !busyIds.has(normalizeEditCanId(can.id)) &&
      !busyCodes.has(normalizeEditCanCode(can.ten_can))
    );
  };

  const handleOpenEditBooking = (b) => {
    if (isBookingEditLocked(b)) {
      showToast('Đơn đã hủy hoặc hoàn thành nên không thể chỉnh sửa.', 'error');
      return;
    }

    let editCheckIn = toEditLocalDate(b.checkIn);
    let editCheckOut = toEditLocalDate(b.checkOut);
    let editCalBaseDate = editCheckIn ? new Date(editCheckIn.getFullYear(), editCheckIn.getMonth(), 1) : new Date();
    editCalBaseDate.setHours(0,0,0,0);
    
    setBookingEditModal({
      show: true,
      data: {
        ...b,
        editCheckIn,
        editCheckOut,
        editCalBaseDate,
        draftDetails: b.chi_tiet_don_dat ? JSON.parse(JSON.stringify(b.chi_tiet_don_dat)) : [],
        editCouponCode: b.couponCode || '',
      }
    });
  };

  const handleEditCanSelectChange = (detailIdx, newCanId) => {
    setBookingEditModal(prev => {
      const newDraftDetails = [...prev.data.draftDetails];
      const newCan = rooms.find(c => String(c.id) === String(newCanId));
      if (newCan) {
        newDraftDetails[detailIdx] = {
          ...newDraftDetails[detailIdx],
          can_homestay_id: newCan.id,
          ten_can: newCan.ten_can,
          loai_homestay_id: newCan.loai_homestay_id
        };
      }
      let newData = { ...prev.data, draftDetails: newDraftDetails };
      newData = recalculateBookingTotals(newData);
      return { ...prev, data: newData };
    });
  };

  const recalculateBookingTotals = (currentData, depositFieldChanged = null) => {
    let { editCheckIn, editCheckOut, editCouponCode, draftDetails, depositPct, depositPaid } = currentData;
    let nights = 0;
    if (editCheckIn && editCheckOut) {
      const diff = editCheckOut.getTime() - editCheckIn.getTime();
      if (diff > 0) nights = Math.round(diff / 86400000);
    }
    let subtotal = 0;
    draftDetails.forEach(ct => {
      // Find roomType price
      const rType = roomTypes.find(rt => String(rt.id) === String(ct.loai_homestay_id));
      const price = rType ? Number(rType.price) : (ct.gia_goc_mot_dem || ct.don_gia || 0);
      subtotal += price * nights;
      ct.thanh_tien = price * nights; // Update detail line total
    });

    let discountAmt = 0;
    if (editCouponCode && subtotal > 0) {
      const c = coupons.find(item => item.code === editCouponCode);
      if (c && subtotal >= (c.minPrice || 0)) {
        discountAmt = c.type === 'tien_mat'
          ? Number(c.discount || 0)
          : Math.round(subtotal * (c.discount / 100));
        if (c.maxDiscount && discountAmt > c.maxDiscount) discountAmt = c.maxDiscount;
      }
    }
    const totalPrice = Math.max(0, subtotal - discountAmt);

    depositPaid = parseFloat(depositPaid) || 0;
    depositPct = parseFloat(depositPct) || 0;

    if (depositFieldChanged === 'pct') {
      depositPaid = Math.round(totalPrice * (depositPct / 100));
    } else if (depositFieldChanged === 'paid') {
      depositPct = totalPrice > 0 ? Math.round((depositPaid / totalPrice) * 100) : 0;
      depositPct = Math.min(100, Math.max(0, depositPct));
    } else {
      depositPct = totalPrice > 0 ? Math.round((depositPaid / totalPrice) * 100) : 0;
      depositPct = Math.min(100, Math.max(0, depositPct));
    }

    return { ...currentData, nights, totalPrice, depositPct, depositPaid };
  };

  const handleEditDateClick = (ts) => {
    setBookingEditModal(prev => {
      let { editCheckIn, editCheckOut } = prev.data;
      const clicked = new Date(ts);
      clicked.setHours(0,0,0,0);

      if (!editCheckIn || (editCheckIn && editCheckOut)) {
        editCheckIn = clicked; editCheckOut = null;
      } else if (clicked.getTime() === editCheckIn.getTime()) {
        editCheckIn = null; editCheckOut = null;
      } else if (clicked < editCheckIn) {
        editCheckIn = clicked;
      } else {
        editCheckOut = clicked;
      }

      let newData = { ...prev.data, editCheckIn, editCheckOut };
      newData = recalculateBookingTotals(newData);
      return { ...prev, data: newData };
    });
  };

  const handleSaveEditBooking = async (e) => {
    e.preventDefault();
    if (isBookingEditLocked(bookingEditModal.data)) {
      showToast('Đơn đã hủy hoặc hoàn thành nên không thể chỉnh sửa.', 'error');
      setBookingEditModal({ show: false, data: null });
      return;
    }
    const { userEmail, userBookingIndex, code, customerName, customerPhone, customerEmail, depositPct, depositPaid, totalPrice, nationality, status, notes, editCheckIn, editCheckOut, editCouponCode, draftDetails, nights } = bookingEditModal.data;
    
    if (!editCheckIn || !editCheckOut || editCheckOut <= editCheckIn) {
      alert('Vui lòng chọn ngày nhận phòng và trả phòng hợp lệ.');
      return;
    }

    const checkInStr = formatEditLocalDate(editCheckIn);
    const checkOutStr = formatEditLocalDate(editCheckOut);

    // Validate room availability for new date range
    let conflict = false;
    let conflictCanCode = '';
    const chosenCanIds = new Set();

    for (const ct of draftDetails) {
      if (chosenCanIds.has(String(ct.can_homestay_id))) {
        alert(`Không thể chọn trùng căn ${ct.ten_can} trong cùng một đơn.`);
        return;
      }
      chosenCanIds.add(String(ct.can_homestay_id));
      
      const availableCans = getEditableAvailableCans(ct.loai_homestay_id, editCheckIn, editCheckOut, bookingEditModal.data);
      if (!availableCans.find(c => String(c.id) === String(ct.can_homestay_id))) {
        conflict = true;
        conflictCanCode = ct.ten_can;
        break;
      }
    }

    if (conflict) {
      alert(`Căn ${conflictCanCode} không còn trống trong khoảng thời gian đã chọn. Vui lòng chọn căn khác hoặc đổi ngày!`);
      return;
    }

    const userBookings = getEditableUserBookings(userEmail, code);
    const targetIndex = findBookingIndex(userBookings, userBookingIndex, code);
    if (!userBookings[targetIndex]) {
      showToast('Không tìm thấy đơn cần sửa. Vui lòng tải lại danh sách đơn!', 'error');
      return;
    }

    const nextBookings = [...userBookings];
    nextBookings[targetIndex] = {
      ...nextBookings[targetIndex],
      customerName,
      customerPhone,
      customerEmail,
      depositPct: Number(depositPct),
      depositPaid: Number(depositPaid),
      totalPrice: Number(totalPrice),
      nationality,
      status,
      notes,
      checkIn: checkInStr,
      checkOut: checkOutStr,
      nights,
      couponCode: editCouponCode,
      chi_tiet_don_dat: draftDetails
    };

    try {
      await saveUserBookingsAndRefresh(userEmail, nextBookings);
      setBookingEditModal({ show: false, data: null });
      showToast('Đã lưu thông tin đơn phòng thành công!');
    } catch (error) {
      console.warn('Could not save edited booking:', error);
      showToast('Không thể lưu thông tin đơn phòng xuống SQL!', 'error');
    }
  };

  // --- ACTIONS FOR 6. REVIEWS MANAGEMENT (reviews) ---
  const handleDeleteReview = async (idx) => {
    const target = reviews[idx];
    if (!target) return;

    if (!window.confirm(`Bạn có chắc chắn muốn xóa đánh giá của đơn ${target.bookingCode || ''}?`)) return;

    try {
      const bookingCode = target.bookingCode;
      const nextReviews = await reviewService.deleteReview(target);
      setReviews(nextReviews);

      bookingService.updateAllUserBookings((userBookings) => {
        let changed = false;
        const nextBookings = userBookings.map((booking) => {
          if (booking.code !== bookingCode) return booking;
          changed = true;
          return { ...booking, review: null, reviewViolated: false };
        });
        return changed ? nextBookings : null;
      });

      const freshBookings = await bookingService.loadAllBookingsFromApi().catch(() => null);
      if (freshBookings) setBookings(freshBookings);

      showToast('Đã xóa đánh giá thành công!');
    } catch (error) {
      console.warn('Could not delete review:', error);
      showToast('Không thể xóa đánh giá khỏi SQL!', 'error');
    }
  };

  // --- ACTIONS FOR 7. MAINTENANCE WINDOWS ---
  const handleOpenMaintenance = (can) => {
    const list = maintenances.filter(m => String(m.can_homestay_id) === String(can.id));
    setMaintenanceModal({
      show: true,
      canData: can,
      list,
      form: { id: null, ngay_bat_dau: '', ngay_ket_thuc: '', ly_do: '', trang_thai: 'dang_len_lich' }
    });
  };

  const handleSaveMaintenance = async (e) => {
    e.preventDefault();
    const { id, ngay_bat_dau, ngay_ket_thuc, ly_do, trang_thai } = maintenanceModal.form;
    if (!ngay_bat_dau || !ngay_ket_thuc || !ly_do.trim()) {
      showToast('Vui lòng điền đủ ngày và lý do bảo trì!', 'error');
      return;
    }

    const payload = {
      id: id || undefined,
      can_homestay_id: maintenanceModal.canData.id,
      ngay_bat_dau,
      ngay_ket_thuc,
      ly_do: ly_do.trim(),
      trang_thai
    };

    try {
      await maintenanceService.saveMaintenance(payload);
      const updatedMnt = await maintenanceService.loadMaintenancesFromApi();
      setMaintenances(updatedMnt);
      setMaintenanceModal(prev => ({
        ...prev,
        list: updatedMnt.filter(m => String(m.can_homestay_id) === String(prev.canData.id)),
        form: { id: null, ngay_bat_dau: '', ngay_ket_thuc: '', ly_do: '', trang_thai: 'dang_len_lich' }
      }));
      showToast(id ? 'Đã cập nhật lịch bảo trì thành công!' : 'Đã thiết lập lịch bảo trì căn homestay thành công!');
    } catch (error) {
      console.warn('Could not save maintenance to SQL:', error);
      showToast('Không thể lưu lịch bảo trì xuống SQL!', 'error');
    }
  };

  const handleEditMaintenance = (item) => {
    setMaintenanceModal(prev => ({
      ...prev,
      form: {
        id: item.id,
        ngay_bat_dau: item.ngay_bat_dau || '',
        ngay_ket_thuc: item.ngay_ket_thuc || '',
        ly_do: item.ly_do || '',
        trang_thai: item.trang_thai || 'dang_len_lich'
      }
    }));

    const start = toEditLocalDate(item.ngay_bat_dau);
    if (start && !Number.isNaN(start.getTime())) {
      setMaintCalBaseDate(new Date(start.getFullYear(), start.getMonth(), 1));
    }
    setMaintHoveredDate(null);
  };

  const handleDeleteMaintenance = (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa lịch bảo trì này?')) return;
    maintenanceService.deleteMaintenance(id);
    const updatedMnt = maintenanceService.getMaintenances();
    setMaintenances(updatedMnt);
    setMaintenanceModal(prev => ({
      ...prev,
      list: updatedMnt.filter(m => String(m.can_homestay_id) === String(prev.canData.id))
    }));
    showToast('Đã xóa lịch bảo trì thành công!');
  };

  const formatDateStr = (str) => {
    if (!str) return '';
    const d = new Date(str);
    if (isNaN(d.getTime())) return str;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  if (!isLoggedIn || (userRole !== 'manager' && userRole !== 'admin')) return null;

  const renderOnsiteCalendarMonth = (monthOffset = 0) => {
    const today = new Date(); today.setHours(0,0,0,0);
    const maxDate = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    const monthLabels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    const handleOnsiteDateClick = (date) => {
      setOnsiteBooking(prev => {
        let newIn = prev.checkIn, newOut = prev.checkOut;
        if (!newIn || (newIn && newOut)) {
          newIn = date; newOut = null;
        } else if (date.getTime() === newIn.getTime()) {
          newIn = null; newOut = null;
        } else if (date < newIn) {
          newIn = date;
        } else {
          newOut = date;
          setIsOnsiteCalendarExpanded(false);
        }
        if ((prev.checkIn !== newIn || prev.checkOut !== newOut) && prev.cart.length > 0) {
          showToast('Đã làm mới lên lịch vì bạn đổi ngày lưu trú.', 'info');
          return { ...prev, checkIn: newIn, checkOut: newOut, cart: [] };
        }
        return { ...prev, checkIn: newIn, checkOut: newOut };
      });
    };

    const getOnsiteDayState = (date) => {
      const timeVal = date.getTime();
      const isSelectable = timeVal >= today.getTime() && timeVal <= maxDate.getTime();
      const { checkIn, checkOut, hoverDate } = onsiteBooking;
      const isCheckIn = checkIn && timeVal === checkIn.getTime();
      const isCheckOut = checkOut && timeVal === checkOut.getTime();
      const inRange = checkIn && checkOut && timeVal > checkIn.getTime() && timeVal < checkOut.getTime();
      const hovered = checkIn && !checkOut && hoverDate && timeVal > checkIn.getTime() && timeVal <= hoverDate.getTime();

      let className = 'cal-day-btn flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors cursor-pointer ';
      if (!isSelectable) {
        className += 'text-on-surface-variant/30 opacity-40 cursor-not-allowed pointer-events-none ';
      } else if (isCheckIn || isCheckOut) {
        className += 'bg-primary text-on-primary shadow-md transform scale-110 font-bold z-10 ';
      } else if (inRange || hovered) {
        className += 'bg-primary/20 text-primary ';
      } else {
        className += 'text-on-surface hover:bg-surface-container-high ';
      }

      return { className, disabled: !isSelectable, selectable: isSelectable };
    };

    return (
      <CalendarMonth
        baseDate={onsiteBooking.calBaseDate}
        monthOffset={monthOffset}
        monthLabels={monthLabels}
        getDayState={getOnsiteDayState}
        onDayClick={handleOnsiteDateClick}
        onDayMouseEnter={(date) => {
          if (onsiteBooking.checkIn && !onsiteBooking.checkOut) {
            setOnsiteBooking(prev => ({ ...prev, hoverDate: date }));
          }
        }}
        onDayMouseLeave={() => {
          if (onsiteBooking.checkIn && !onsiteBooking.checkOut) {
            setOnsiteBooking(prev => ({ ...prev, hoverDate: null }));
          }
        }}
        rootClassName="flex-1 min-w-[250px]"
        headerClassName="text-center font-bold text-xs text-on-surface mb-4"
        monthLabelClassName="font-bold"
        weekdaysClassName="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2 gap-y-2"
        gridClassName="grid grid-cols-7 gap-y-1 justify-items-center"
        spacerClassName="cal-day-btn invisible"
      />
    );
  };
  const renderHolidayCalendarMonth = (monthOffset = 0) => {
    const monthLabels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    const handleHolidayDateClick = (date) => {
      setHolidayModal(prev => {
        let newIn = prev.data.ngay_bat_dau, newOut = prev.data.ngay_ket_thuc;
        if (!newIn || (newIn && newOut)) {
          newIn = date; newOut = null;
        } else if (date.getTime() === newIn.getTime()) {
          newIn = null; newOut = null;
        } else if (date < newIn) {
          newIn = date;
        } else {
          newOut = date;
        }
        return { ...prev, data: { ...prev.data, ngay_bat_dau: newIn, ngay_ket_thuc: newOut } };
      });
    };

    const getHolidayDayState = (date) => {
      const timeVal = date.getTime();
      const { ngay_bat_dau, ngay_ket_thuc, hoverDate } = holidayModal.data;
      const isCheckIn = ngay_bat_dau && timeVal === ngay_bat_dau.getTime();
      const isCheckOut = ngay_ket_thuc && timeVal === ngay_ket_thuc.getTime();
      const inRange = ngay_bat_dau && ngay_ket_thuc && timeVal > ngay_bat_dau.getTime() && timeVal < ngay_ket_thuc.getTime();
      const hovered = ngay_bat_dau && !ngay_ket_thuc && hoverDate && timeVal > ngay_bat_dau.getTime() && timeVal <= hoverDate.getTime();

      let className = 'cal-day-btn flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors cursor-pointer select-none ';
      if (isCheckIn || isCheckOut) {
        className += 'bg-primary text-on-primary shadow-md transform scale-110 font-bold z-10 ';
      } else if (inRange || hovered) {
        className += 'bg-primary/20 text-primary ';
      } else {
        className += 'text-on-surface hover:bg-surface-container-high ';
      }

      return { className, disabled: false, selectable: true };
    };

    return (
      <CalendarMonth
        baseDate={holidayModal.data.calBaseDate}
        monthOffset={monthOffset}
        monthLabels={monthLabels}
        getDayState={getHolidayDayState}
        onDayClick={handleHolidayDateClick}
        onDayMouseEnter={(date) => {
          if (holidayModal.data.ngay_bat_dau && !holidayModal.data.ngay_ket_thuc) {
            setHolidayModal(prev => ({ ...prev, data: { ...prev.data, hoverDate: date } }));
          }
        }}
        onDayMouseLeave={() => {
          if (holidayModal.data.ngay_bat_dau && !holidayModal.data.ngay_ket_thuc) {
            setHolidayModal(prev => ({ ...prev, data: { ...prev.data, hoverDate: null } }));
          }
        }}
        rootClassName="flex-1 min-w-[250px]"
        headerClassName="text-center font-bold text-xs text-on-surface mb-4"
        monthLabelClassName="font-bold"
        weekdaysClassName="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2 gap-y-2"
        gridClassName="grid grid-cols-7 gap-y-1 justify-items-center"
        spacerClassName="cal-day-btn invisible"
      />
    );
  };
  return (
    <>
      <DashboardLayout
        activeTab={activeTab}
        userRole={userRole}
        isSidebarOpen={isSidebarOpen}
        onTabSwitch={handleTabSwitch}
        onCloseSidebar={() => setIsSidebarOpen(false)}
        toolbarProps={{
          isAddUserOpen,
          onOpenSidebar: () => setIsSidebarOpen(true),
          onCreateRoom: () => setRoomModal({ show: true, mode: 'create', data: { id: null, loai_homestay_id: '', ten_can: '', trang_thai: 'hoat_dong', images: [], imageFiles: [] } }),
          onCreateType: () => setTypeModal({
            show: true,
            mode: 'create',
            data: {
              id: null,
              name: '',
              price: '',
              maxGuests: '',
              description: '',
              image: '',
              icon: 'hotel',
              area: '',
              bedrooms: '',
              bathrooms: '',
              amenities: [],
              gia_tri_phu_thu_cuoi_tuan: 0,
              gia_tri_phu_thu_ngay_le: 0
            }
          }),
          onCreateHoliday: () => setHolidayModal({ show: true, mode: 'create', data: { id: null, ten_ngay_le: '', ngay_bat_dau: null, ngay_ket_thuc: null, lap_lai_hang_nam: 1, ghi_chu: '', calBaseDate: new Date(), hoverDate: null } }),
          onCreateCoupon: () => setCouponModal({ show: true, mode: 'create', data: { code: '', type: 'phan_tram', discount: '', minPrice: '', maxDiscount: '', ngay_bat_dau: '', ngay_ket_thuc: '', gioi_han_su_dung: '' } }),
          onOpenOnsiteBooking: () => handleTabSwitch('onsite_booking'),
          onOpenAddUser: () => setIsAddUserOpen(true)
        }}
      >
            {/* 1. ROOMS WORKSPACE */}
            {activeTab === 'rooms' && (
              <ManagerRoomList
                rooms={rooms}
                filteredRooms={filteredRooms}
                roomTypes={roomTypes}
                maintenances={maintenances}
                roomQuery={roomQuery}
                onQueryChange={setRoomQuery}
                onOpenMaintenance={handleOpenMaintenance}
                onEditRoom={(can) => setRoomModal({ show: true, mode: 'edit', data: { ...can, images: can.images || [], imageFiles: [] } })}
                onDeleteRoom={handleDeleteRoom}
              />
            )}

            {/* 2. ROOM TYPES WORKSPACE */}
            {activeTab === 'types' && (
              <ManagerTypeList
                roomTypes={roomTypes}
                filteredTypes={filteredTypes}
                rooms={rooms}
                typeQuery={typeQuery}
                onQueryChange={setTypeQuery}
                onEditType={(type) => setTypeModal({
                  show: true,
                  mode: 'edit',
                  data: homestayTypeService.normalizeLoaiHomestay(type)
                })}
                onDeleteType={handleDeleteRoomType}
              />
            )}

            {/* 3. HOLIDAYS WORKSPACE */}
            {activeTab === 'holidays' && (
              <ManagerHolidayList
                holidays={holidays}
                filteredHolidays={filteredHolidays}
                holidayQuery={holidayQuery}
                onQueryChange={setHolidayQuery}
                onEditHoliday={handleOpenEditHoliday}
                onDeleteHoliday={handleDeleteHoliday}
              />
            )}

            {/* PRICE CONFIG WORKSPACE */}
            {activeTab === 'price_config' && (
              <ManagerPriceConfig
                roomTypes={roomTypes}
                monthlyPriceAdjustments={monthlyPriceAdjustments}
                onPriceConfigChange={handlePriceConfigChange}
                onSavePriceConfig={handleSavePriceConfig}
                onMonthlyPriceConfigChange={handleMonthlyPriceConfigChange}
                onSaveMonthlyPriceConfig={handleSaveMonthlyPriceConfig}
              />
            )}

            {/* 4. BOOKINGS WORKSPACE */}
            {activeTab === 'approvals' && (
              <ManagerApprovals
                bookings={bookings}
                filteredBookings={filteredBookings}
                bookingQuery={bookingQuery}
                bookingStatusFilter={bookingStatusFilter}
                onQueryChange={setBookingQuery}
                onStatusFilterChange={setBookingStatusFilter}
                onApproveCancelRequest={handleApproveCancelRequest}
                onCancelBookingByHost={handleCancelBookingByHost}
                onViewBooking={(booking) => setBookingDetailsModal({ show: true, data: booking })}
                onEditBooking={handleOpenEditBooking}
                canEditBooking={(booking) => !isBookingEditLocked(booking)}
                formatDateStr={formatDateStr}
              />
            )}

            {/* 5. COUPONS WORKSPACE */}
            {activeTab === 'coupons' && (
              <ManagerCouponList
                coupons={coupons}
                filteredCoupons={filteredCoupons}
                couponQuery={couponQuery}
                onQueryChange={setCouponQuery}
                onEditCoupon={(coupon) => setCouponModal({ show: true, mode: 'edit', data: { ...coupon } })}
                onDeleteCoupon={handleDeleteCoupon}
                getCouponUsageCount={couponService.getCouponUsageCount}
              />
            )}

            {/* 6. REVIEWS WORKSPACE */}
            {activeTab === 'reviews' && (
              <ManagerReviewList
                reviews={reviews}
                filteredReviews={filteredReviews}
                reviewQuery={reviewQuery}
                reviewStarFilter={reviewStarFilter}
                reviewImageFilter={reviewImageFilter}
                onQueryChange={setReviewQuery}
                onStarFilterChange={setReviewStarFilter}
                onImageFilterChange={setReviewImageFilter}
                onDeleteReview={handleDeleteReview}
              />
            )}

            {/* 5. ONSITE BOOKING WORKSPACE */}
            {activeTab === 'onsite_booking' && (
              <ManagerOnsiteBooking
                roomTypes={roomTypes}
                coupons={coupons}
                onsiteBooking={onsiteBooking}
                onsiteAvailableCans={onsiteAvailableCans}
                isSubmitting={isOnsiteSubmitting}
                setOnsiteBooking={setOnsiteBooking}
                isCalendarExpanded={isOnsiteCalendarExpanded}
                setIsCalendarExpanded={setIsOnsiteCalendarExpanded}
                onSubmit={handleOnsiteSave}
                onEmailBlur={handleOnsiteEmailBlur}
                onAddCan={handleAddOnsiteCan}
                onCancel={() => handleTabSwitch('approvals')}
                renderCalendarMonth={renderOnsiteCalendarMonth}
                formatDateStr={formatDateStr}
              />
            )}

            {/* ADMIN TAB: USERS MANAGEMENT */}
            {activeTab === 'users' && userRole === 'admin' && (
              <ManagerUserManagement
                users={users}
                filteredUsers={filteredUsers}
                userQuery={userQuery}
                userEmail={userEmail}
                isAddUserOpen={isAddUserOpen}
                addForm={addForm}
                onQueryChange={setUserQuery}
                onAddFormChange={(partial) => setAddForm(prev => ({ ...prev, ...partial }))}
                onCloseAddUser={() => setIsAddUserOpen(false)}
                onSubmitAddUser={handleAddUserSubmit}
                onUserRoleChange={handleUserRoleChange}
                onToggleLockUser={handleToggleLockUser}
                getAvatar={userService.getAvatar}
              />
            )}

            {/* ADMIN TAB: STATS & REPORTING */}
            {activeTab === 'stats' && userRole === 'admin' && (
              <ManagerStatistics
                stats={adminStats}
                bookings={bookings}
                coupons={coupons}
                rooms={rooms}
                roomTypes={roomTypes}
                reviews={reviews}
              />
            )}

      </DashboardLayout>

      {/* --- FORM MODAL: ROOM --- */}
      <ManagerRoomModal
        roomModal={roomModal}
        roomTypes={roomTypes}
        setRoomModal={setRoomModal}
        onSubmit={handleSaveRoom}
        onImageUpload={handleImageUpload}
      />
      {/* --- FORM MODAL: ROOM TYPE --- */}
      <ManagerRoomTypeModal
        typeModal={typeModal}
        setTypeModal={setTypeModal}
        onSubmit={handleSaveRoomType}
      />
      {/* --- FORM MODAL: HOLIDAY --- */}
      <ManagerHolidayModal
        holidayModal={holidayModal}
        setHolidayModal={setHolidayModal}
        onSubmit={handleSaveHoliday}
        renderCalendarMonth={renderHolidayCalendarMonth}
      />
      {/* --- FORM MODAL: COUPON --- */}
      <ManagerCouponModal
        couponModal={couponModal}
        setCouponModal={setCouponModal}
        onSubmit={handleSaveCoupon}
      />
      {/* --- MODAL: BOOKING DETAILS --- */}
      <ManagerBookingDetailsModal
        bookingDetailsModal={bookingDetailsModal}
        setBookingDetailsModal={setBookingDetailsModal}
        formatDateStr={formatDateStr}
      />
      {/* --- MODAL: EDIT BOOKING --- */}
      <ManagerBookingEditModal
        bookingEditModal={bookingEditModal}
        setBookingEditModal={setBookingEditModal}
        onSubmit={handleSaveEditBooking}
        bookings={bookings}
        maintenances={maintenances}
        roomTypes={roomTypes}
        coupons={coupons}
        isCancelledEditBooking={isCancelledEditBooking}
        toEditStayDateTime={toEditStayDateTime}
        getEditableAvailableCans={getEditableAvailableCans}
        onEditDateClick={handleEditDateClick}
        onCanSelectChange={handleEditCanSelectChange}
        recalculateBookingTotals={recalculateBookingTotals}
      />
      {/* --- MODAL: MAINTENANCE --- */}
      <ManagerMaintenanceModal
        maintenanceModal={maintenanceModal}
        setMaintenanceModal={setMaintenanceModal}
        onSubmit={handleSaveMaintenance}
        onEdit={handleEditMaintenance}
        onDelete={handleDeleteMaintenance}
        renderCalendarMonth={renderMaintCalendarMonth}
      />

    </>
  );
};

export default ManagerDashboard;
