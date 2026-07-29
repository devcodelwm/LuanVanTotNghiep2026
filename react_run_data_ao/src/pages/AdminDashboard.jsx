import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

export default function AdminDashboard() {
  const { currentUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Guard routing
  useEffect(() => {
    if (!isLoggedIn || currentUser?.role !== 'admin') {
      navigate('/');
    }
  }, [isLoggedIn, currentUser, navigate]);

  // Tab State
  const [activeTab, setActiveTab] = useState('users'); // users, stats

  // Data States
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);

  // Form states - Member Add
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [formUserName, setFormUserName] = useState('');
  const [formUserEmail, setFormUserEmail] = useState('');
  const [formUserPassword, setFormUserPassword] = useState('');
  const [formUserRole, setFormUserRole] = useState('user');

  // Form states - Member Edit Name
  const [editingUser, setEditingUser] = useState(null);
  const [editUserName, setEditUserName] = useState('');

  const [filterMonth, setFilterMonth] = useState(() => String(new Date().getMonth() + 1)); // '1'-'12' or 'all'
  const [filterYear, setFilterYear] = useState(() => String(new Date().getFullYear())); // e.g. '2026'

  const [hoveredPoint, setHoveredPoint] = useState(null);

  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const loadAllData = () => {
    setUsers(HomerAPI.getUsers());
    setBookings(HomerAPI.getBookings());
    setRooms(HomerAPI.getRooms());
  };

  useEffect(() => {
    loadAllData();
  }, [activeTab]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  // --- CRUD USER MANAGEMENT ---
  const handleRoleChange = (email, newRole) => {
    const targetIdx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (targetIdx > -1) {
      const updatedUser = { ...users[targetIdx], role: newRole };
      HomerAPI.saveUser(updatedUser);
      loadAllData();
      showToast(`Đã đổi vai trò của ${email} sang "${newRole}"!`);
    }
  };

  const handleToggleLock = (email) => {
    const targetIdx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (targetIdx > -1) {
      const isLockedNow = !users[targetIdx].isLocked;
      const updatedUser = { ...users[targetIdx], isLocked: isLockedNow };
      HomerAPI.saveUser(updatedUser);
      loadAllData();
      showToast(`Đã ${isLockedNow ? 'khóa' : 'mở khóa'} tài khoản ${email}!`);
    }
  };

  const openEditUser = (user) => {
    setEditingUser(user);
    setEditUserName(user.name || '');
  };

  const handleEditUserSubmit = (e) => {
    e.preventDefault();
    if (!editUserName.trim()) return;

    HomerAPI.updateUserProfile(editingUser.email, { name: editUserName.trim() });
    
    setEditingUser(null);
    loadAllData();
    showToast(`Đã cập nhật họ tên cho tài khoản ${editingUser.email}!`);
  };

  const handleDeleteUser = (email) => {
    if (!confirm(`Bạn có chắc muốn xóa vĩnh viễn tài khoản ${email}? Hành động này không thể hoàn tác.`)) return;
    HomerAPI.deleteUser(email);
    // clean profile
    localStorage.removeItem('homer_profile_' + email);
    localStorage.removeItem('homer_avatar_' + email);
    loadAllData();
    showToast(`Đã xóa tài khoản ${email} thành công!`);
  };

  const handleAddUserSubmit = (e) => {
    e.preventDefault();
    const emailClean = formUserEmail.trim().toLowerCase();
    const nameClean = formUserName.trim();

    if (!nameClean || !emailClean || !formUserPassword) {
      alert('Vui lòng điền đầy đủ các thông tin bắt buộc (*)!');
      return;
    }
    if (formUserPassword.length < 6) {
      alert('Mật khẩu phải từ 6 ký tự trở lên!');
      return;
    }

    const emailExists = users.some(u => u.email.toLowerCase() === emailClean);
    if (emailExists) {
      alert('Email đăng nhập này đã được sử dụng!');
      return;
    }

    const newUser = {
      name: nameClean,
      email: emailClean,
      password: formUserPassword,
      role: formUserRole
    };

    HomerAPI.saveUser(newUser);

    setFormUserName('');
    setFormUserEmail('');
    setFormUserPassword('');
    setFormUserRole('user');
    setShowAddUserForm(false);
    loadAllData();
    showToast('Thêm thành viên mới thành công!');
  };

  // --- STATS COMPILE ---
  const getAdvancedStats = () => {
    const now = new Date();

    const matchesPeriod = (b, m, y) => {
      if (!b.createdAt) return false;
      const created = new Date(b.createdAt);
      if (isNaN(created.getTime())) return false;
      const bM = created.getMonth() + 1;
      const bY = created.getFullYear();
      if (m === 'all') {
        return String(bY) === String(y);
      }
      return String(bM) === String(m) && String(bY) === String(y);
    };

    // 1. FILTERED ACTIVE BOOKINGS
    const activeBookings = bookings.filter(b => matchesPeriod(b, filterMonth, filterYear));
    const confirmedActive = activeBookings.filter(b => b.status === 'Đã xác nhận');

    // 2. OVERVIEW & REVENUE METRICS
    const totalRevenue = confirmedActive.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    const bookingCount = activeBookings.length;
    const confirmedCount = confirmedActive.length;
    const pendingCount = activeBookings.filter(b => b.status === 'Chờ xác nhận').length;
    const cancelledCount = activeBookings.filter(b => b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt').length;

    // GROWTH RATES (MoM & YoY)
    let momGrowth = null;
    let yoyGrowth = null;

    if (filterMonth === 'all') {
      const prevYear = Number(filterYear) - 1;
      const prevYearBookings = bookings.filter(b => matchesPeriod(b, 'all', prevYear));
      const prevYearRevenue = prevYearBookings
        .filter(b => b.status === 'Đã xác nhận')
        .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
      
      if (prevYearRevenue > 0) {
        yoyGrowth = ((totalRevenue - prevYearRevenue) / prevYearRevenue) * 100;
      }
    } else {
      const prevM = Number(filterMonth) === 1 ? 12 : Number(filterMonth) - 1;
      const prevYForMoM = Number(filterMonth) === 1 ? Number(filterYear) - 1 : Number(filterYear);
      const prevMoMBookings = bookings.filter(b => matchesPeriod(b, prevM, prevYForMoM));
      const prevMoMRevenue = prevMoMBookings
        .filter(b => b.status === 'Đã xác nhận')
        .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
      
      if (prevMoMRevenue > 0) {
        momGrowth = ((totalRevenue - prevMoMRevenue) / prevMoMRevenue) * 100;
      }

      const prevYoYYear = Number(filterYear) - 1;
      const prevYoYBookings = bookings.filter(b => matchesPeriod(b, filterMonth, prevYoYYear));
      const prevYoYRevenue = prevYoYBookings
        .filter(b => b.status === 'Đã xác nhận')
        .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

      if (prevYoYRevenue > 0) {
        yoyGrowth = ((totalRevenue - prevYoYRevenue) / prevYoYRevenue) * 100;
      }
    }

    // 3. ROOM OCCUPANCY & OCCUPANCY RATE
    const roomOccupancyStats = rooms.map(r => {
      const roomBookings = activeBookings.filter(b => String(b.roomId) === String(r.id));
      const roomConfirmed = roomBookings.filter(b => b.status === 'Đã xác nhận');
      const nights = roomConfirmed.reduce((sum, b) => sum + (b.nights || 0), 0);
      const revenue = roomConfirmed.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
      return {
        id: r.id,
        name: r.name,
        image: r.image || '',
        price: r.price || 0,
        totalCount: roomBookings.length,
        confirmedCount: roomConfirmed.length,
        nights: nights,
        revenue: revenue
      };
    });

    const topOccupiedRooms = [...roomOccupancyStats]
      .sort((a, b) => b.nights - a.nights)
      .slice(0, 5);

    const bottomOccupiedRooms = [...roomOccupancyStats]
      .sort((a, b) => a.nights - b.nights);

    const avgLengthOfStay = confirmedCount > 0
      ? (confirmedActive.reduce((sum, b) => sum + (b.nights || 0), 0) / confirmedCount).toFixed(1)
      : 0;

    const totalNightsSold = confirmedActive.reduce((sum, b) => sum + (b.nights || 0), 0);

    // 4. PROMOTIONS & VOUCHERS
    const promoCounts = {};
    const promoRevenueContribution = {};
    let totalDiscountAmount = 0;

    confirmedActive.forEach(b => {
      totalDiscountAmount += (b.discountAmount || 0);
      if (b.discountCode) {
        promoCounts[b.discountCode] = (promoCounts[b.discountCode] || 0) + 1;
        promoRevenueContribution[b.discountCode] = (promoRevenueContribution[b.discountCode] || 0) + (b.totalPrice || 0);
      }
    });

    const sortedPromoCodes = Object.entries(promoCounts)
      .map(([code, count]) => ({
        code,
        count,
        indirectRevenue: promoRevenueContribution[code] || 0
      }))
      .sort((a, b) => b.count - a.count);

    const mostUsedPromo = sortedPromoCodes[0] || { code: 'Không sử dụng', count: 0, indirectRevenue: 0 };

    const highestRevenuePromo = Object.entries(promoRevenueContribution)
      .map(([code, rev]) => ({ code, revenue: rev }))
      .sort((a, b) => b.revenue - a.revenue)[0] || { code: 'Không có', revenue: 0 };

    // 5. CUSTOMER INSIGHTS & BEHAVIOR
    let newCustomers = 0;
    let returningCustomers = 0;

    const periodStart = filterMonth === 'all'
      ? new Date(Number(filterYear), 0, 1)
      : new Date(Number(filterYear), Number(filterMonth) - 1, 1);

    const activeCustomerEmails = new Set(
      confirmedActive.map(b => b.customerEmail?.toLowerCase().trim()).filter(Boolean)
    );

    activeCustomerEmails.forEach(email => {
      const hasPriorBooking = bookings.some(b => 
        b.customerEmail?.toLowerCase().trim() === email &&
        b.status === 'Đã xác nhận' &&
        b.createdAt &&
        new Date(b.createdAt) < periodStart
      );
      if (hasPriorBooking) {
        returningCustomers++;
      } else {
        newCustomers++;
      }
    });

    let totalLeadTimeDays = 0;
    let leadTimeCount = 0;
    confirmedActive.forEach(b => {
      if (b.checkIn && b.createdAt) {
        const checkInD = new Date(b.checkIn);
        const createdD = new Date(b.createdAt);
        checkInD.setHours(0,0,0,0);
        createdD.setHours(0,0,0,0);
        const diff = Math.max(0, Math.ceil((checkInD - createdD) / (1000 * 60 * 60 * 24)));
        totalLeadTimeDays += diff;
        leadTimeCount++;
      }
    });
    const avgLeadTime = leadTimeCount > 0 ? (totalLeadTimeDays / leadTimeCount).toFixed(1) : 0;

    let weekdayCheckins = 0;
    let weekendCheckins = 0;
    confirmedActive.forEach(b => {
      if (b.checkIn) {
        const day = new Date(b.checkIn).getDay();
        if (day === 0 || day === 6) {
          weekendCheckins++;
        } else {
          weekdayCheckins++;
        }
      }
    });
    const totalCheckins = weekdayCheckins + weekendCheckins;
    const weekdayPct = totalCheckins > 0 ? Math.round((weekdayCheckins / totalCheckins) * 100) : 0;
    const weekendPct = totalCheckins > 0 ? Math.round((weekendCheckins / totalCheckins) * 100) : 0;

    let chartLabels = [];
    let chartValues = [];
    if (filterMonth === 'all') {
      chartLabels = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
      chartValues = Array(12).fill(0);
      bookings
        .filter(b => b.status === 'Đã xác nhận' && b.createdAt)
        .forEach(b => {
          const d = new Date(b.createdAt);
          if (String(d.getFullYear()) === String(filterYear)) {
            chartValues[d.getMonth()] += (b.totalPrice || 0);
          }
        });
    } else {
      const daysInMonth = new Date(Number(filterYear), Number(filterMonth), 0).getDate();
      chartLabels = [];
      chartValues = Array(daysInMonth).fill(0);
      for (let d = 1; d <= daysInMonth; d++) {
        chartLabels.push(String(d).padStart(2, '0'));
      }
      bookings
        .filter(b => b.status === 'Đã xác nhận' && b.createdAt)
        .forEach(b => {
          const d = new Date(b.createdAt);
          if (String(d.getMonth() + 1) === String(filterMonth) && String(d.getFullYear()) === String(filterYear)) {
            const date = d.getDate();
            if (date >= 1 && date <= daysInMonth) {
              chartValues[date - 1] += (b.totalPrice || 0);
            }
          }
        });
    }

    return {
      activeBookings,
      confirmedActive,
      totalRevenue,
      bookingCount,
      confirmedCount,
      pendingCount,
      cancelledCount,
      momGrowth,
      yoyGrowth,
      roomOccupancyStats,
      topOccupiedRooms,
      bottomOccupiedRooms,
      avgLengthOfStay,
      totalNightsSold,
      sortedPromoCodes,
      mostUsedPromo,
      highestRevenuePromo,
      totalDiscountAmount,
      newCustomers,
      returningCustomers,
      avgLeadTime,
      weekdayPct,
      weekendPct,
      chartLabels,
      chartValues
    };
  };

  const stats = getAdvancedStats();

  const svgWidth = 500;
  const svgHeight = 200;
  const paddingX = 45;
  const paddingY = 25;
  const plotWidth = svgWidth - 2 * paddingX;
  const plotHeight = svgHeight - 2 * paddingY;
  
  const points = stats.chartLabels.map((lbl, idx) => {
    const val = stats.chartValues[idx];
    const maxVal = Math.max(...stats.chartValues, 1);
    const x = paddingX + (stats.chartLabels.length > 1 ? idx * (plotWidth / (stats.chartLabels.length - 1)) : plotWidth / 2);
    const y = svgHeight - paddingY - (val / maxVal) * plotHeight;
    return { x, y, val, label: lbl };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${svgHeight - paddingY} L ${points[0].x} ${svgHeight - paddingY} Z`
    : '';

  return (
    <div className="pt-[76px] h-screen overflow-hidden flex flex-col text-left">
      <div className="flex-grow flex overflow-hidden">
        
        {/* Left Sidebar */}
        <div className="w-64 border-r border-outline-variant/30 bg-surface-container-lowest flex flex-col shrink-0">
          <div className="p-6 border-b border-outline-variant/30 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[32px]">admin_panel_settings</span>
            <div>
              <h3 className="font-extrabold text-sm text-on-surface leading-tight">Homer Complex</h3>
              <p className="text-[9px] text-on-surface-variant/70 font-bold uppercase tracking-wider mt-0.5">Quản trị viên</p>
            </div>
          </div>
          
          {/* Tab selectors */}
          <div className="flex-grow py-4 flex flex-col gap-1 overflow-y-auto font-bold text-xs select-none">
            <button
              onClick={() => { setActiveTab('users'); setShowAddUserForm(false); setEditingUser(null); }}
              className={`flex items-center gap-3 px-6 py-3.5 hover:bg-surface-container-low/50 hover:text-on-surface transition-all border-l-4 border-transparent text-left ${
                activeTab === 'users' 
                  ? 'bg-primary/5 text-primary border-primary font-black' 
                  : 'text-on-surface-variant/70'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">group</span>
              <span>Quản lý người dùng</span>
            </button>
            <button
              onClick={() => { setActiveTab('stats'); }}
              className={`flex items-center gap-3 px-6 py-3.5 hover:bg-surface-container-low/50 hover:text-on-surface transition-all border-l-4 border-transparent text-left ${
                activeTab === 'stats' 
                  ? 'bg-primary/5 text-primary border-primary font-black' 
                  : 'text-on-surface-variant/70'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">analytics</span>
              <span>Báo cáo thống kê</span>
            </button>
          </div>
        </div>

        {/* Workspace Area */}
        <div className="flex-grow flex flex-col overflow-hidden bg-surface/30 relative">
          
          {/* Title Row */}
          <div className="px-8 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-lowest shrink-0">
            <h2 className="font-extrabold text-lg text-on-surface">
              {activeTab === 'users' && 'Quản lý tài khoản người dùng'}
              {activeTab === 'stats' && 'Báo cáo & Thống kê doanh thu'}
            </h2>

            {/* Actions button */}
            <div>
              {activeTab === 'users' && !showAddUserForm && !editingUser && (
                <button onClick={() => setShowAddUserForm(true)} className="bg-primary text-on-primary px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm shadow-primary/20">
                  <span className="material-symbols-outlined text-sm font-bold">person_add</span>Thêm thành viên
                </button>
              )}
            </div>
          </div>

          {/* Toast Notification */}
          {toastMessage && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[200] pointer-events-auto opacity-100 transition-all duration-300">
              <div className="flex items-center gap-3 bg-[#0b1c30] text-white px-5 py-3 rounded-full shadow-2xl text-xs font-semibold">
                <span className="material-symbols-outlined text-sm text-green-400">check_circle</span>
                <span>{toastMessage}</span>
              </div>
            </div>
          )}

          {/* Content Scrollable area */}
          <div className="flex-grow p-8 overflow-y-auto">
            
            {/* TAB: USERS */}
            {activeTab === 'users' && (
              <div className="space-y-6 text-xs">
                
                {/* Form: Add User */}
                {showAddUserForm && (
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-md mx-auto animate-scaleUp">
                    <h3 className="font-extrabold text-sm text-on-surface mb-6 uppercase tracking-wider border-b border-outline-variant/20 pb-3 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">person_add</span>
                      Thêm tài khoản thành viên mới
                    </h3>

                    <form onSubmit={handleAddUserSubmit} className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Họ và tên *</label>
                        <input type="text" value={formUserName} onChange={(e) => setFormUserName(e.target.value)} required placeholder="Nguyễn Văn A" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Email đăng nhập *</label>
                        <input type="email" value={formUserEmail} onChange={(e) => setFormUserEmail(e.target.value)} required placeholder="your_email@gmail.com" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Mật khẩu khởi tạo *</label>
                        <input type="password" value={formUserPassword} onChange={(e) => setFormUserPassword(e.target.value)} required placeholder="Tối thiểu từ 6 ký tự" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Phân quyền (Role) *</label>
                        <select value={formUserRole} onChange={(e) => setFormUserRole(e.target.value)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3">
                          <option value="user">Khách hàng (user)</option>
                          <option value="quanly">Quản lý (quanly)</option>
                          <option value="admin">Quản trị viên (admin)</option>
                        </select>
                      </div>

                      <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/20">
                        <button type="button" onClick={() => setShowAddUserForm(false)} className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all font-bold">Hủy bỏ</button>
                        <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-90 transition-opacity font-bold shadow-sm">Thêm thành viên</button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Form: Edit User */}
                {editingUser && (
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-md mx-auto animate-scaleUp">
                    <h3 className="font-extrabold text-sm text-on-surface mb-6 uppercase tracking-wider border-b border-outline-variant/20 pb-3 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">edit</span>
                      Sửa họ và tên thành viên
                    </h3>

                    <form onSubmit={handleEditUserSubmit} className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Email đăng nhập</label>
                        <input type="email" value={editingUser.email} disabled className="rounded-xl border-outline-variant bg-surface-container-low text-on-surface-variant/70 py-2 px-3 cursor-not-allowed border" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Họ và tên mới *</label>
                        <input type="text" value={editUserName} onChange={(e) => setEditUserName(e.target.value)} required placeholder="Nguyễn Văn A" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                      </div>

                      <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/20">
                        <button type="button" onClick={() => setEditingUser(null)} className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all font-bold">Hủy bỏ</button>
                        <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-90 transition-opacity font-bold shadow-sm">Lưu thay đổi</button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Users List Table */}
                {!showAddUserForm && !editingUser && (
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                          <th className="p-4">Họ và tên</th>
                          <th className="p-4">Email liên hệ</th>
                          <th className="p-4">Vai trò (Role)</th>
                          <th className="p-4 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u, i) => {
                          const isSelf = u.email.toLowerCase() === currentUser.email.toLowerCase();
                          const savedAvatar = localStorage.getItem('homer_avatar_' + u.email);

                          return (
                            <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                              <td className="p-4 font-bold text-on-surface flex items-center gap-3">
                                {savedAvatar ? (
                                  <img src={savedAvatar} alt={u.name} className="w-8 h-8 rounded-full object-cover shadow-sm border border-outline-variant/20 shrink-0" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">{u.name ? u.name.charAt(0).toUpperCase() : 'U'}</div>
                                )}
                                <div>
                                  <div>{u.name || 'Người dùng'}</div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    {isSelf && <span className="text-[9px] bg-primary-container/10 text-primary px-1.5 py-0.5 rounded font-normal">Tài khoản của bạn</span>}
                                    {u.isLocked ? (
                                      <span className="text-[9px] bg-red-100 text-red-700 border border-red-200 px-1.5 py-0.5 rounded font-bold">Đã khóa</span>
                                    ) : (
                                      <span className="text-[9px] bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-bold">Hoạt động</span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 font-medium text-on-surface-variant">{u.email}</td>
                              <td className="p-4">
                                <select 
                                  value={u.role} 
                                  disabled={isSelf}
                                  onChange={(e) => handleRoleChange(u.email, e.target.value)}
                                  className="rounded-xl border-outline-variant bg-transparent text-xs py-1 px-2.5 focus:border-primary focus:ring-primary focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                  <option value="user">Khách hàng (user)</option>
                                  <option value="quanly">Quản lý (quanly)</option>
                                  <option value="admin">Quản trị viên (admin)</option>
                                </select>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button 
                                    onClick={() => handleToggleLock(u.email)} 
                                    disabled={isSelf}
                                    className={`p-2 border rounded-xl transition-all inline-flex items-center justify-center bg-surface-container-lowest shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${
                                      u.isLocked ? 'border-green-500 text-green-600 hover:bg-green-50' : 'border-error text-error hover:bg-error-container/20'
                                    }`}
                                    title={u.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                                  >
                                    <span className="material-symbols-outlined text-[16px]">{u.isLocked ? 'lock_open' : 'lock'}</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: STATS REPORT */}
            {activeTab === 'stats' && (
              <div className="space-y-6 text-xs animate-scaleUp">
                
                {/* 1. Time Period Selector (Month & Year Filter) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-surface-container-low border border-outline-variant/30 rounded-3xl p-5 gap-4">
                  <div>
                    <h3 className="font-extrabold text-sm text-on-surface">Bộ phân tích dữ liệu Homestay</h3>
                    <p className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">Báo cáo hiệu suất kinh doanh, lấp đầy phòng và hành vi khách hàng</p>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {/* Month selector */}
                    <div className="flex flex-col gap-1 w-1/2 sm:w-32">
                      <span className="text-[9px] font-bold text-on-surface-variant/70 uppercase">Tháng</span>
                      <select
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(e.target.value)}
                        className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest focus:border-primary text-xs py-2 px-3 font-semibold text-on-surface"
                      >
                        <option value="all">Cả năm</option>
                        {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((m) => (
                          <option key={m} value={m}>Tháng {m}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year selector */}
                    <div className="flex flex-col gap-1 w-1/2 sm:w-28">
                      <span className="text-[9px] font-bold text-on-surface-variant/70 uppercase">Năm</span>
                      <select
                        value={filterYear}
                        onChange={(e) => setFilterYear(e.target.value)}
                        className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest focus:border-primary text-xs py-2 px-3 font-semibold text-on-surface"
                      >
                        <option value="2025">2025</option>
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. Visual Revenue Chart & Status Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Revenue Chart */}
                  <div className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col gap-4 relative">
                    <div className="flex justify-between items-center border-b border-outline-variant/10 pb-3">
                      <h3 className="font-extrabold text-sm text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">show_chart</span>
                        Xu hướng doanh thu {filterMonth === 'all' ? `năm ${filterYear}` : `tháng ${filterMonth}/${filterYear}`}
                      </h3>
                      <span className="text-[9px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Đơn vị: VNĐ</span>
                    </div>

                    {stats.chartValues.every(v => v === 0) ? (
                      <div className="h-[200px] flex flex-col items-center justify-center text-on-surface-variant opacity-60 font-medium">
                        <span className="material-symbols-outlined text-3xl mb-2 text-on-surface-variant/40">query_stats</span>
                        Không có dữ liệu doanh thu trong khoảng thời gian này
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 relative">
                        <div className="h-[200px] relative mt-4">
                          {/* Tooltip Overlay */}
                          {hoveredPoint !== null && points[hoveredPoint] && (
                            <div 
                              className="absolute bg-[#0e1726] text-white rounded-lg px-2.5 py-1.5 shadow-lg z-20 pointer-events-none text-[9px] font-extrabold whitespace-nowrap transition-all duration-150"
                              style={{ 
                                left: `${(points[hoveredPoint].x / svgWidth) * 100}%`, 
                                top: `${(points[hoveredPoint].y / svgHeight) * 100}%`,
                                transform: 'translate(-50%, -130%)'
                              }}
                            >
                              <div>{points[hoveredPoint].label}</div>
                              <div className="text-primary mt-0.5">{points[hoveredPoint].val.toLocaleString('vi-VN')}đ</div>
                            </div>
                          )}

                          <svg className="w-full h-full overflow-visible" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none">
                            <defs>
                              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#65558f" stopOpacity="0.35" />
                                <stop offset="100%" stopColor="#65558f" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>
                            
                            {/* Horizontal Grid lines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
                              const y = paddingY + r * plotHeight;
                              return (
                                <line key={i} x1={paddingX} y1={y} x2={svgWidth - paddingX} y2={y} stroke="rgba(0,0,0,0.06)" strokeDasharray="3 3" />
                              );
                            })}

                            {/* Gradient Area */}
                            {areaPath && <path d={areaPath} fill="url(#chartGradient)" />}
                            
                            {/* Trend Line */}
                            {linePath && <path d={linePath} fill="none" stroke="#65558f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                            
                            {/* Hover Columns */}
                            {points.map((p, idx) => {
                              const colWidth = plotWidth / (points.length - 1 || 1);
                              const xStart = p.x - colWidth / 2;
                              return (
                                <rect
                                  key={idx}
                                  x={xStart}
                                  y={paddingY}
                                  width={colWidth}
                                  height={plotHeight}
                                  fill="transparent"
                                  className="cursor-pointer"
                                  onMouseEnter={() => setHoveredPoint(idx)}
                                  onMouseLeave={() => setHoveredPoint(null)}
                                />
                              );
                            })}

                            {/* Dots */}
                            {points.map((p, idx) => (
                              <circle
                                key={idx}
                                cx={p.x}
                                cy={p.y}
                                r={hoveredPoint === idx ? 6 : 4}
                                fill="#ffffff"
                                stroke="#65558f"
                                strokeWidth={hoveredPoint === idx ? 3.5 : 2.5}
                                className="transition-all duration-150 pointer-events-none"
                              />
                            ))}
                          </svg>
                        </div>

                        {/* X Axis Labels */}
                        <div className="flex justify-between px-[45px] text-[9px] text-on-surface-variant/80 font-bold select-none border-t border-outline-variant/10 pt-2">
                          {stats.chartLabels.map((lbl, idx) => {
                            const isSelected = hoveredPoint === idx;
                            const isMajorLabel = stats.chartLabels.length <= 12 || idx === 0 || idx === stats.chartLabels.length - 1 || (idx + 1) % 5 === 0;
                            return (
                              <span key={idx} className={`text-center transition-colors min-w-[12px] ${isSelected ? 'text-primary font-black' : ''}`}>
                                {isMajorLabel || isSelected ? lbl : '·'}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status Breakdown card */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-3 mb-4 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">donut_large</span>
                        Cơ cấu Trạng thái Đơn hàng
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-on-surface">Tổng số bookings:</span>
                          <span className="font-black text-primary text-sm">{stats.bookingCount} đơn</span>
                        </div>
                        
                        <div className="space-y-2.5">
                          {/* Green (Confirmed) */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500"></span> Thành công</span>
                              <span>{stats.confirmedCount} đơn ({stats.bookingCount > 0 ? Math.round((stats.confirmedCount / stats.bookingCount) * 100) : 0}%)</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-green-500 h-full" style={{ width: `${stats.bookingCount > 0 ? (stats.confirmedCount / stats.bookingCount) * 100 : 0}%` }}></div>
                            </div>
                          </div>

                          {/* Blue (Pending) */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Đang chờ duyệt</span>
                              <span>{stats.pendingCount} đơn ({stats.bookingCount > 0 ? Math.round((stats.pendingCount / stats.bookingCount) * 100) : 0}%)</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-blue-500 h-full" style={{ width: `${stats.bookingCount > 0 ? (stats.pendingCount / stats.bookingCount) * 100 : 0}%` }}></div>
                            </div>
                          </div>

                          {/* Red (Cancelled) */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Đã hủy</span>
                              <span>{stats.cancelledCount} đơn ({stats.bookingCount > 0 ? Math.round((stats.cancelledCount / stats.bookingCount) * 100) : 0}%)</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-red-500 h-full" style={{ width: `${stats.bookingCount > 0 ? (stats.cancelledCount / stats.bookingCount) * 100 : 0}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-on-surface-variant/70 italic border-t border-outline-variant/10 pt-3 mt-4">
                      * Tỷ lệ trên tổng số đơn phát sinh trong khoảng thời gian đang lọc.
                    </div>
                  </div>
                </div>

                {/* 3. SECTION 1: FINANCIAL OVERVIEW & GROWTH */}
                <div className="space-y-3">
                  <h3 className="font-extrabold text-sm text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-base font-bold">payments</span>
                    Phân tích tài chính & Doanh thu thực tế
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Revenue Card */}
                    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-2xl font-bold">monetization_on</span>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Tổng doanh thu thực tế</p>
                          <h3 className="text-lg font-black text-on-surface mt-0.5">{stats.totalRevenue.toLocaleString('vi-VN')}đ</h3>
                          <p className="text-[9px] text-emerald-600 font-bold mt-0.5">Từ đơn "Đã duyệt/hoàn thành"</p>
                        </div>
                      </div>
                    </div>

                    {/* MoM Growth Card */}
                    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-2xl font-bold">trending_up</span>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Tăng trưởng MoM (Tháng trước)</p>
                          <h3 className="text-base font-black text-on-surface mt-0.5">
                            {stats.momGrowth !== null ? (
                              <span className={stats.momGrowth >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {stats.momGrowth >= 0 ? `▲ +${stats.momGrowth.toFixed(1)}%` : `▼ ${stats.momGrowth.toFixed(1)}%`}
                              </span>
                            ) : (
                              <span className="text-on-surface-variant/50">N/A</span>
                            )}
                          </h3>
                          <p className="text-[9px] text-on-surface-variant/70 font-bold mt-0.5">So với tháng liền trước</p>
                        </div>
                      </div>
                    </div>

                    {/* YoY Growth Card */}
                    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-2xl font-bold">query_stats</span>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Tăng trưởng YoY (Cùng kỳ năm ngoái)</p>
                          <h3 className="text-base font-black text-on-surface mt-0.5">
                            {stats.yoyGrowth !== null ? (
                              <span className={stats.yoyGrowth >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {stats.yoyGrowth >= 0 ? `▲ +${stats.yoyGrowth.toFixed(1)}%` : `▼ ${stats.yoyGrowth.toFixed(1)}%`}
                              </span>
                            ) : (
                              <span className="text-on-surface-variant/50">N/A</span>
                            )}
                          </h3>
                          <p className="text-[9px] text-on-surface-variant/70 font-bold mt-0.5">So với cùng kỳ năm trước</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. SECTION 2: ROOM OCCUPANCY & PERFORMANCE */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top 5 Rooms Rented (Lấp đầy nhất) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
                    <div className="border-b border-outline-variant/10 pb-3 flex justify-between items-center">
                      <h3 className="font-extrabold text-sm text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">hotel</span>
                        Top 5 Phòng lấp đầy nhất (Thuê nhiều nhất)
                      </h3>
                      <span className="text-[10px] text-primary font-bold">ALOS: {stats.avgLengthOfStay} đêm / đơn</span>
                    </div>

                    {stats.topOccupiedRooms.length === 0 ? (
                      <div className="text-center py-12 text-on-surface-variant opacity-60">Chưa có dữ liệu thuê phòng.</div>
                    ) : (
                      <div className="space-y-4">
                        {stats.topOccupiedRooms.map((r, i) => {
                          const maxNights = Math.max(...stats.topOccupiedRooms.map(item => item.nights), 1);
                          const pct = Math.round((r.nights / maxNights) * 100);
                          return (
                            <div key={i} className="flex items-center gap-3">
                              <img src={r.image} alt={r.name} className="w-10 h-10 rounded-xl object-cover border border-outline-variant/30 shrink-0 shadow-sm" />
                              <div className="flex-grow min-w-0">
                                <div className="flex justify-between text-xs font-bold text-on-surface mb-1">
                                  <span className="truncate pr-2">{r.name}</span>
                                  <span className="shrink-0">{r.nights} đêm</span>
                                </div>
                                <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                                  <div className="bg-primary h-full rounded-full" style={{ width: `${pct}%` }}></div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Least Rented Rooms (Kích cầu giảm giá) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
                    <div className="border-b border-outline-variant/10 pb-3">
                      <h3 className="font-extrabold text-sm text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-error text-base font-bold">notification_important</span>
                        Gợi ý kích cầu (Phòng ít được thuê nhất)
                      </h3>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold text-[9px] uppercase tracking-wider">
                            <th className="p-3">Tên phòng</th>
                            <th className="p-3 text-center">Đêm thuê</th>
                            <th className="p-3 text-right">Doanh thu phòng</th>
                            <th className="p-3 text-right">Đề xuất hành động</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.bottomOccupiedRooms.slice(0, 3).map((r, i) => (
                            <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors text-xs font-semibold">
                              <td className="p-3 font-bold text-on-surface">{r.name}</td>
                              <td className="p-3 text-center font-bold text-on-surface-variant">{r.nights} đêm</td>
                              <td className="p-3 text-right text-primary font-bold">{r.revenue.toLocaleString('vi-VN')}đ</td>
                              <td className="p-3 text-right">
                                <span className="inline-block text-[9px] bg-red-50 text-red-600 border border-red-200 font-extrabold rounded-lg px-2 py-0.5">Giảm giá 15% kích cầu</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 5. SECTION 3: PROMOTIONS & VOUCHERS */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Promo KPIs */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-3 mb-4 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">sell</span>
                        Thống kê Voucher & Ưu đãi
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="bg-surface-container-low/40 rounded-2xl p-4 border border-outline-variant/10">
                          <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Tổng tiền hệ thống chiết khấu</p>
                          <h3 className="text-lg font-black text-red-600 mt-1">-{stats.totalDiscountAmount.toLocaleString('vi-VN')}đ</h3>
                          <p className="text-[9px] text-on-surface-variant/70 mt-0.5">Hỗ trợ giảm trực tiếp vào hóa đơn khách hàng</p>
                        </div>

                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-on-surface-variant">Mã dùng nhiều nhất:</span>
                            <span className="font-black text-on-surface">{stats.mostUsedPromo.code} ({stats.mostUsedPromo.count} lần)</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-on-surface-variant">Mã đem lại doanh thu cao nhất:</span>
                            <span className="font-black text-primary">{stats.highestRevenuePromo.code}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[9px] text-on-surface-variant/60 italic border-t border-outline-variant/10 pt-3 mt-4">
                      * Phân tích giúp đánh giá hiệu quả chiến dịch khuyến mãi của Homestay.
                    </div>
                  </div>

                  {/* Promo breakdown table */}
                  <div className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-extrabold text-sm text-on-surface mb-4 uppercase tracking-wider border-b border-outline-variant/10 pb-3 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary text-base font-bold">loyalty</span>
                      Bảng xếp hạng hiệu suất mã giảm giá
                    </h3>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold text-[9px] uppercase tracking-wider">
                            <th className="p-3">Mã KM (Promo Code)</th>
                            <th className="p-3 text-center">Tần suất áp dụng</th>
                            <th className="p-3 text-right">Doanh thu gián tiếp mang lại</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.sortedPromoCodes.length === 0 ? (
                            <tr>
                              <td colSpan="3" className="text-center py-8 text-on-surface-variant opacity-60">Chưa áp dụng mã KM nào trong khoảng thời gian này.</td>
                            </tr>
                          ) : (
                            stats.sortedPromoCodes.map((c, i) => (
                              <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors text-xs font-semibold">
                                <td className="p-3 font-bold text-on-surface">{c.code}</td>
                                <td className="p-3 text-center text-on-surface-variant font-bold">{c.count} lần</td>
                                <td className="p-3 text-right text-green-600 font-extrabold">{c.indirectRevenue.toLocaleString('vi-VN')}đ</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 6. SECTION 4: CUSTOMER INSIGHTS & BEHAVIOR */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* New vs Returning Customers */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-3 mb-4 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">group</span>
                        Khách hàng Mới & Khách quay lại
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-on-surface">Tổng số khách trong kỳ:</span>
                          <span className="font-black text-on-surface text-sm">{stats.newCustomers + stats.returningCustomers} người</span>
                        </div>

                        <div className="space-y-2.5">
                          {/* New Customers */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span>Khách hàng mới (New)</span>
                              <span>{stats.newCustomers} người ({stats.newCustomers + stats.returningCustomers > 0 ? Math.round((stats.newCustomers / (stats.newCustomers + stats.returningCustomers)) * 100) : 0}%)</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-blue-500 h-full" style={{ width: `${stats.newCustomers + stats.returningCustomers > 0 ? (stats.newCustomers / (stats.newCustomers + stats.returningCustomers)) * 100 : 0}%` }}></div>
                            </div>
                          </div>

                          {/* Returning Customers */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span>Khách quay lại (Returning)</span>
                              <span>{stats.returningCustomers} người ({stats.newCustomers + stats.returningCustomers > 0 ? Math.round((stats.returningCustomers / (stats.newCustomers + stats.returningCustomers)) * 100) : 0}%)</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-indigo-600 h-full" style={{ width: `${stats.newCustomers + stats.returningCustomers > 0 ? (stats.returningCustomers / (stats.newCustomers + stats.returningCustomers)) * 100 : 0}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-[9px] text-on-surface-variant/60 italic border-t border-outline-variant/10 pt-3 mt-4">
                      * Nhận diện bằng email đã có đơn đặt phòng thành công từ trước kỳ báo cáo.
                    </div>
                  </div>

                  {/* Day of Week booking habits (Ngày thường vs Cuối tuần) */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-3 mb-4 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">calendar_month</span>
                        Hành vi lưu trú theo thứ
                      </h3>

                      <div className="space-y-4">
                        <div className="bg-surface-container-low/40 rounded-2xl p-4 border border-outline-variant/10 flex justify-between items-center">
                          <div>
                            <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider">Thời gian đặt trước (Lead Time)</p>
                            <h3 className="text-base font-black text-primary mt-1">{stats.avgLeadTime} ngày</h3>
                          </div>
                          <span className="material-symbols-outlined text-2xl text-primary opacity-60">schedule</span>
                        </div>

                        <div className="space-y-2.5">
                          {/* Weekday checkins */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span>Check-in Ngày thường (Thứ 2 - Thứ 6)</span>
                              <span>{stats.weekdayPct}%</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-teal-500 h-full" style={{ width: `${stats.weekdayPct}%` }}></div>
                            </div>
                          </div>

                          {/* Weekend checkins */}
                          <div>
                            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mb-1">
                              <span>Check-in Cuối tuần (Thứ 7, CN)</span>
                              <span>{stats.weekendPct}%</span>
                            </div>
                            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                              <div className="bg-amber-500 h-full" style={{ width: `${stats.weekendPct}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[9px] text-on-surface-variant/60 italic border-t border-outline-variant/10 pt-3 mt-4">
                      * Thống kê theo ngày nhận phòng cụ thể của khách.
                    </div>
                  </div>

                  {/* Summary Notes Card */}
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-3 mb-3 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">assessment</span>
                        Kết luận khuyến nghị (BI Insights)
                      </h3>

                      <ul className="space-y-2 text-[10px] font-medium text-on-surface-variant leading-relaxed list-disc list-inside">
                        {stats.confirmedCount > 0 ? (
                          <>
                            <li>Thời gian đặt phòng trước trung bình của khách là <strong>{stats.avgLeadTime} ngày</strong>. Hãy duy trì các chiến dịch truyền thông trước thời điểm này.</li>
                            {stats.weekendPct > stats.weekdayPct ? (
                              <li>Khách hàng xu hướng check-in vào cuối tuần nhiều hơn (<strong>{stats.weekendPct}%</strong>). Hãy cân nhắc tăng nhẹ giá cuối tuần hoặc giảm giá ngày thường.</li>
                            ) : (
                              <li>Lượt check-in ngày thường chiếm ưu thế (<strong>{stats.weekdayPct}%</strong>). Cơ cấu vận hành đang hoạt động rất tốt trong tuần.</li>
                            )}
                            {stats.returningCustomers > 0 ? (
                              <li>Tỷ lệ giữ chân khách hàng (Retention Rate) đạt <strong>{Math.round((stats.returningCustomers / (stats.newCustomers + stats.returningCustomers)) * 100)}%</strong>. Cần gửi thêm voucher tri ân để chăm sóc tệp này.</li>
                            ) : (
                              <li>Tệp khách hàng chủ yếu là khách mới. Hãy phát hành voucher giảm giá đặc biệt cho lần lưu trú tiếp theo để tăng tỷ lệ quay lại.</li>
                            )}
                          </>
                        ) : (
                          <li>Chưa có đủ số liệu đặt phòng thành công trong khoảng thời gian đang lọc để đưa ra khuyến nghị phân tích hành vi.</li>
                        )}
                      </ul>
                    </div>

                    <div className="bg-primary/5 rounded-xl p-3 border border-primary/10 mt-4 text-[9px] font-bold text-primary flex items-center gap-2">
                      <span className="material-symbols-outlined text-xs">lightbulb</span>
                      Hệ thống tự động biên dịch thông tin hành vi!
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
