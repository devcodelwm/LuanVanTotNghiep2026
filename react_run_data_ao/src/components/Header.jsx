import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';

export default function Header() {
  const { currentUser, isLoggedIn, logout } = useAuth();
  const { searchState, updateSearchState, resetSearchState } = useBooking();
  const location = useLocation();
  const navigate = useNavigate();

  const isHomepage = location.pathname === '/' || location.pathname === '/home';
  const isRoomPage = location.pathname.includes('/room/');
  const isBookingsPage = location.pathname.includes('/bookings');
  const isProfilePage = location.pathname.includes('/profile');
  const isManagerPage = location.pathname.includes('/manager');
  const isLoginPage = location.pathname.includes('/login');
  const isAdminPage = location.pathname.includes('/admin');

  // UI States
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGuestsDropdown, setShowGuestsDropdown] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0);

  // References to handle click-outside
  const datepickerRef = useRef(null);
  const guestsRef = useRef(null);

  // Local state for guest counters during editing (syncs with searchState)
  const [adults, setAdults] = useState(searchState.adults);
  const [children, setChildren] = useState(searchState.children);
  const [infants, setInfants] = useState(searchState.infants);

  // Local state for datepicker during editing
  const [localCheckIn, setLocalCheckIn] = useState(searchState.checkIn ? new Date(searchState.checkIn) : null);
  const [localCheckOut, setLocalCheckOut] = useState(searchState.checkOut ? new Date(searchState.checkOut) : null);

  const [avatar, setAvatar] = useState(null);

  const loadAvatar = () => {
    if (currentUser) {
      const savedAvatar = localStorage.getItem('homer_avatar_' + currentUser.email);
      if (savedAvatar) {
        setAvatar(savedAvatar);
      } else {
        const profile = JSON.parse(localStorage.getItem('homer_profile_' + currentUser.email) || '{}');
        setAvatar(profile.avatar || null);
      }
    } else {
      setAvatar(null);
    }
  };

  useEffect(() => {
    loadAvatar();
  }, [currentUser]);

  useEffect(() => {
    const handleStorageUpdate = () => {
      loadAvatar();
    };
    window.addEventListener('storage-update', handleStorageUpdate);
    return () => window.removeEventListener('storage-update', handleStorageUpdate);
  }, [currentUser]);

  useEffect(() => {
    setAdults(searchState.adults);
    setChildren(searchState.children);
    setInfants(searchState.infants);
    setLocalCheckIn(searchState.checkIn ? new Date(searchState.checkIn) : null);
    setLocalCheckOut(searchState.checkOut ? new Date(searchState.checkOut) : null);
  }, [searchState]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event) {
      if (datepickerRef.current && !datepickerRef.current.contains(event.target)) {
        setShowDatePicker(false);
      }
      if (guestsRef.current && !guestsRef.current.contains(event.target)) {
        setShowGuestsDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Format date helper
  const formatDate = (date) => {
    if (!date) return 'Thêm ngày';
    const d = new Date(date);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  // Profile Avatar Base64 or Initials
  const getAvatarContent = () => {
    if (!currentUser) return null;
    if (avatar) {
      return <img src={avatar} alt="Avatar" className="w-8 h-8 rounded-full object-cover" />;
    }
    const initial = currentUser.name ? currentUser.name.charAt(0).toUpperCase() : currentUser.email.charAt(0).toUpperCase();
    return (
      <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-bold flex items-center justify-center text-sm shadow-inner">
        {initial}
      </div>
    );
  };

  // Back button generator based on location
  const renderBackButton = () => {
    if (isHomepage) return null;
    
    let path = '/';
    let label = 'Quay lại trang chủ';
    if (isRoomPage || isProfilePage) {
      path = '/';
      label = 'Quay lại danh sách';
    }

    return (
      <Link to={path} className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors mr-2 flex-shrink-0">
        <span className="material-symbols-outlined text-base">arrow_back</span>
        <span className="hidden sm:inline">{label}</span>
      </Link>
    );
  };

  // Guests counting
  const totalGuests = adults + children + infants;

  const handleGuestChange = (type, action) => {
    if (type === 'adults') {
      if (action === 'dec') setAdults(prev => Math.max(0, prev - 1));
      if (action === 'inc') setAdults(prev => prev + 1);
    } else if (type === 'children') {
      if (action === 'dec') setChildren(prev => Math.max(0, prev - 1));
      if (action === 'inc') setChildren(prev => prev + 1);
    } else if (type === 'infants') {
      if (action === 'dec') setInfants(prev => Math.max(0, prev - 1));
      if (action === 'inc') setInfants(prev => prev + 1);
    }
  };

  const clearGuests = () => {
    setAdults(0);
    setChildren(0);
    setInfants(0);
    updateSearchState({
      adults: 0,
      children: 0,
      infants: 0
    });
    setTimeout(() => {
      window.dispatchEvent(new Event('storage-update'));
    }, 50);
  };

  const handleApplySearch = () => {
    updateSearchState({
      checkIn: localCheckIn ? localCheckIn.toISOString() : null,
      checkOut: localCheckOut ? localCheckOut.toISOString() : null,
      adults,
      children,
      infants
    });
    setShowDatePicker(false);
    setShowGuestsDropdown(false);
    setShowMobileSearch(false);
    
    // Nếu không ở homepage, redirect về homepage để hiển thị kết quả
    if (!isHomepage) {
      navigate('/');
    } else {
      window.dispatchEvent(new Event('storage-update'));
    }
  };

  const handleLogoutClick = () => {
    logout();
    updateSearchState({ showOnlyFavorites: false });
    setTimeout(() => {
      window.dispatchEvent(new Event('storage-update'));
    }, 50);
    navigate('/');
  };

  // --- Calendar Date Processing ---
  const today = new Date();
  today.setHours(0,0,0,0);
  const maxDate = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());

  const handleDateClick = (date) => {
    if (!localCheckIn || (localCheckIn && localCheckOut)) {
      setLocalCheckIn(date);
      setLocalCheckOut(null);
    } else {
      if (date.getTime() <= localCheckIn.getTime()) {
        setLocalCheckIn(date);
      } else {
        const diffTime = date.getTime() - localCheckIn.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays < 1) {
          alert('Ngày trả phòng phải sau ngày nhận ít nhất 1 đêm!');
          return;
        }
        setLocalCheckOut(date);
      }
    }
  };

  const clearDates = () => {
    setLocalCheckIn(null);
    setLocalCheckOut(null);
    updateSearchState({
      checkIn: null,
      checkOut: null
    });
    setTimeout(() => {
      window.dispatchEvent(new Event('storage-update'));
    }, 50);
  };

  const handleMobileClearAll = () => {
    setLocalCheckIn(null);
    setLocalCheckOut(null);
    setAdults(0);
    setChildren(0);
    setInfants(0);
    updateSearchState({
      checkIn: null,
      checkOut: null,
      adults: 0,
      children: 0,
      infants: 0
    });
    setShowMobileSearch(false);
    setTimeout(() => {
      window.dispatchEvent(new Event('storage-update'));
    }, 50);
  };

  // Render Month helper
  const renderMonth = (monthOffset) => {
    const vietnameseMonths = [
      "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
      "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
    ];
    const targetDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();

    const firstDayIndex = targetDate.getDay();
    const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // CN=0 chuyển thành 6, T2=1 thành 0
    const lastDay = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let s = 0; s < startOffset; s++) {
      days.push(<div key={`empty-${s}`} className="w-8 h-8"></div>);
    }

    for (let d = 1; d <= lastDay; d++) {
      const currentDayDate = new Date(year, month, d);
      currentDayDate.setHours(0,0,0,0);
      const timeVal = currentDayDate.getTime();

      const isDisabled = timeVal < today.getTime() || timeVal > maxDate.getTime();
      const isStart = localCheckIn && timeVal === localCheckIn.getTime();
      const isEnd = localCheckOut && timeVal === localCheckOut.getTime();
      const isInRange = localCheckIn && localCheckOut && timeVal > localCheckIn.getTime() && timeVal < localCheckOut.getTime();

      let dayClass = "w-8 h-8 rounded-full flex items-center justify-center font-medium transition-all select-none focus:outline-none ";
      if (isDisabled) {
        dayClass += "text-on-surface-variant/20 cursor-not-allowed pointer-events-none";
      } else if (isStart || isEnd) {
        dayClass += "font-bold text-on-primary bg-primary cursor-pointer scale-105";
      } else if (isInRange) {
        dayClass += "text-primary bg-primary/10 hover:bg-primary/20 cursor-pointer";
      } else {
        dayClass += "text-on-surface hover:bg-surface-container-high cursor-pointer";
      }

      days.push(
        <button
          key={`day-${d}`}
          className={dayClass}
          onClick={(e) => {
            e.preventDefault();
            if (!isDisabled) handleDateClick(currentDayDate);
          }}
          disabled={isDisabled}
        >
          {d}
        </button>
      );
    }

    return (
      <div key={`month-${monthOffset}`} className="flex flex-col min-w-[240px]">
        <div className="text-center font-bold text-sm mb-3 text-on-surface">
          {vietnameseMonths[month]} năm {year}
        </div>
        <div className="grid grid-cols-7 gap-x-1 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2">
          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(wk => (
            <div key={wk}>{wk}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1 gap-x-1 text-center text-xs">
          {days}
        </div>
      </div>
    );
  };

  return (
    <>
      <header className="fixed top-0 w-full h-[76px] z-50 bg-surface shadow-sm px-margin-mobile md:px-margin-desktop py-4 border-b border-surface-variant/50 flex items-center transition-all duration-300">
        <div className="max-w-container-max mx-auto w-full flex items-center justify-between">
          
          {/* Left Segment: Logo */}
          <div className="flex items-center flex-shrink-0 min-w-0 md:min-w-[140px]">
            <Link className="flex items-center gap-2 group" to="/">
              <span className="material-symbols-outlined text-primary text-[32px] group-hover:scale-110 transition-transform">cottage</span>
              <span className="font-headline-md text-headline-md font-bold text-primary tracking-tight hidden md:inline">Homer</span>
            </Link>
          </div>

          {/* Middle Segment: Search Bar (Desktop) */}
          {isHomepage && (
            <div className="relative flex-grow hidden md:flex justify-center px-4">
              <div className="flex items-center bg-surface-container-lowest border border-outline-variant rounded-full shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                
                <div 
                  className="px-6 py-2 hover:bg-surface-container-low rounded-l-full transition-colors flex flex-col justify-center select-none"
                  onClick={() => {
                    setShowDatePicker(!showDatePicker);
                    setShowGuestsDropdown(false);
                  }}
                >
                  <span className="font-label-sm text-label-sm text-on-surface font-bold">Nhận phòng</span>
                  <span className={`text-sm font-light truncate w-24 ${localCheckIn ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                    {localCheckIn ? formatDate(localCheckIn) : 'Thêm ngày'}
                  </span>
                </div>

                <div 
                  className="px-6 py-2 hover:bg-surface-container-low transition-colors flex flex-col justify-center select-none"
                  onClick={() => {
                    setShowDatePicker(!showDatePicker);
                    setShowGuestsDropdown(false);
                  }}
                >
                  <span className="font-label-sm text-label-sm text-on-surface font-bold">Trả phòng</span>
                  <span className={`text-sm font-light truncate w-24 ${localCheckOut ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                    {localCheckOut ? formatDate(localCheckOut) : 'Thêm ngày'}
                  </span>
                </div>

                <div 
                  className="relative px-6 py-2 hover:bg-surface-container-low transition-colors flex flex-col justify-center select-none min-w-[120px]"
                  onClick={() => {
                    setShowGuestsDropdown(!showGuestsDropdown);
                    setShowDatePicker(false);
                  }}
                >
                  <div className="flex flex-col justify-center select-none">
                    <span className="font-label-sm text-label-sm text-on-surface font-bold">Khách</span>
                    <span className={`text-sm font-light truncate w-24 ${totalGuests > 0 ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                      {totalGuests > 0 ? `${totalGuests} khách` : 'Thêm khách'}
                    </span>
                  </div>
                </div>

                <div className="pl-4 pr-3 py-2 hover:bg-surface-container-low rounded-r-full transition-colors flex items-center justify-center">
                  <button 
                    onClick={handleApplySearch}
                    className="bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center hover:bg-primary-container transition-colors shadow-sm select-none"
                  >
                    <span className="material-symbols-outlined text-xl">search</span>
                  </button>
                </div>
              </div>

              {/* Datepicker Dropdown (Desktop) */}
              {showDatePicker && (
                <div 
                  ref={datepickerRef}
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-3 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-6 z-50 w-[780px]"
                >
                  <div className="flex items-center justify-between mb-4">
                    <button 
                      onClick={() => setCurrentMonthOffset(prev => prev - 1)}
                      className="w-10 h-10 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>
                    <div className="flex-grow text-center font-bold text-base text-on-surface">Chọn ngày nhận/trả phòng (Tối đa 3 tháng)</div>
                    <button 
                      onClick={() => setCurrentMonthOffset(prev => prev + 1)}
                      className="w-10 h-10 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                  </div>
                  <div className="flex gap-8 select-none justify-center">
                    {renderMonth(currentMonthOffset)}
                    {renderMonth(currentMonthOffset + 1)}
                  </div>
                  <div className="flex justify-between items-center mt-6 pt-4 border-t border-outline-variant/30">
                    <div className="text-sm font-semibold text-primary">
                      {!localCheckIn ? 'Vui lòng chọn ngày nhận phòng' : 
                       !localCheckOut ? `Nhận phòng: ${formatDate(localCheckIn)} - Chọn trả phòng` : 
                       `Thời gian: ${formatDate(localCheckIn)} - ${formatDate(localCheckOut)}`}
                    </div>
                    <div className="flex gap-3">
                      <button 
                        onClick={clearDates}
                        className="px-4 py-2 hover:bg-surface-container-low text-on-surface font-semibold text-sm rounded-lg transition-colors"
                      >
                        Xóa ngày
                      </button>
                      <button 
                        onClick={handleApplySearch}
                        className="px-4 py-2 bg-primary text-on-primary font-semibold text-sm rounded-lg hover:bg-primary-container transition-colors"
                      >
                        Xác nhận tìm
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Guests Selector Dropdown (Desktop) */}
              {showGuestsDropdown && (
                <div 
                  ref={guestsRef}
                  className="absolute right-12 top-full mt-3 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-5 z-50 w-[300px] flex flex-col gap-4 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-on-surface">Người lớn</span>
                      <span className="text-xs text-on-surface-variant">Từ 13 tuổi trở lên</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleGuestChange('adults', 'dec')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">-</button>
                      <span className="font-bold text-sm w-4 text-center">{adults}</span>
                      <button onClick={() => handleGuestChange('adults', 'inc')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">+</button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-on-surface">Trẻ em</span>
                      <span className="text-xs text-on-surface-variant">Độ tuổi 2 - 12</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleGuestChange('children', 'dec')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">-</button>
                      <span className="font-bold text-sm w-4 text-center">{children}</span>
                      <button onClick={() => handleGuestChange('children', 'inc')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">+</button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-on-surface">Em bé</span>
                      <span className="text-xs text-on-surface-variant">Dưới 2 tuổi</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleGuestChange('infants', 'dec')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">-</button>
                      <span className="font-bold text-sm w-4 text-center">{infants}</span>
                      <button onClick={() => handleGuestChange('infants', 'inc')} className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-all font-semibold">+</button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-3 border-t border-outline-variant/30">
                    <button onClick={clearGuests} className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors underline">Xóa</button>
                    <button onClick={handleApplySearch} className="px-4 py-2 bg-primary text-on-primary font-semibold text-xs rounded-lg hover:bg-primary-container transition-colors">Xác nhận tìm</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Spacing element for pages without middle search bar */}
          {!isHomepage && <div className="flex-grow hidden md:flex justify-center px-4"></div>}

          {/* Mobile Sticky Bar (Search Pill) */}
          {isHomepage && (
            <div className="md:hidden flex-grow mx-2 min-w-0 select-none">
              <div 
                onClick={() => setShowMobileSearch(true)}
                className="w-full flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/60 pl-3 pr-4 py-1.5 rounded-full shadow-sm hover:shadow transition-all cursor-pointer text-[11px] select-none min-w-0"
              >
                <span className="material-symbols-outlined text-primary text-base flex-shrink-0">search</span>
                <div className="flex flex-col text-left min-w-0">
                  <span className="font-bold text-on-surface truncate">
                    {localCheckIn && localCheckOut ? `${formatDate(localCheckIn).substring(0,5)} - ${formatDate(localCheckOut).substring(0,5)}` : 'Đâu cũng được'}
                  </span>
                  <span className="text-[9px] text-on-surface-variant/60 truncate">
                    {totalGuests > 0 ? `${totalGuests} khách` : 'Tuần bất kỳ · Thêm khách'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Right Segment: Back Buttons and Profile Menu */}
          <div className="flex items-center gap-2 md:gap-4 flex-shrink-0 justify-end min-w-0 md:min-w-[180px]">
            {renderBackButton()}
            
            {/* Profile Menu Dropdown */}
            <div className="relative group">
              <div className="flex items-center gap-3 cursor-pointer select-none">
                {isLoggedIn ? (
                  <div className="flex items-center gap-2 border border-outline-variant rounded-full p-1 pl-3 bg-surface-container-lowest hover:shadow-sm transition-all">
                    <span className="text-xs font-semibold text-on-surface hidden lg:inline-block max-w-[100px] truncate">
                      {currentUser.name}
                    </span>
                    {getAvatarContent()}
                  </div>
                ) : (
                  <Link 
                    to="/login"
                    className="w-10 h-10 border border-primary text-primary hover:bg-primary hover:text-on-primary transition-all rounded-full flex items-center justify-center shrink-0"
                    title="Đăng nhập / Đăng ký"
                  >
                    <span className="material-symbols-outlined text-xl">account_circle</span>
                  </Link>
                )}
              </div>

              {/* Profile Dropdown Links */}
              {isLoggedIn && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <div className="px-4 py-2.5 border-b border-outline-variant/30 flex flex-col">
                    <span className="font-bold text-xs text-on-surface leading-tight">{currentUser.name}</span>
                    <span className="text-[10px] text-on-surface-variant truncate mt-0.5">{currentUser.email}</span>
                  </div>
                  
                  <Link to="/profile" className="flex items-center gap-3 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-low transition-colors">
                    <span className="material-symbols-outlined text-sm">person</span>
                    Trang cá nhân
                  </Link>
                  
                  <Link to="/bookings" className="flex items-center gap-3 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-low transition-colors">
                    <span className="material-symbols-outlined text-sm">book_online</span>
                    Lịch sử đặt phòng
                  </Link>

                  <button 
                    onClick={() => {
                      updateSearchState({ showOnlyFavorites: true });
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-low transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-sm">favorite</span>
                    Phòng đã lưu
                  </button>

                  {(currentUser.role === 'quanly' || currentUser.role === 'admin') && (
                    <Link to="/manager" className="flex items-center gap-3 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-low transition-colors">
                      <span className="material-symbols-outlined text-sm">dashboard</span>
                      Dashboard Quản lý
                    </Link>
                  )}

                  {currentUser.role === 'admin' && (
                    <Link to="/admin" className="flex items-center gap-3 px-4 py-2 text-xs text-on-surface hover:bg-surface-container-low transition-colors">
                      <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
                      Dashboard Admin
                    </Link>
                  )}

                  <div className="border-t border-outline-variant/30 mt-1 pt-1">
                    <button 
                      onClick={handleLogoutClick}
                      className="w-full flex items-center gap-3 px-4 py-2 text-xs text-error font-semibold hover:bg-error-container/10 transition-colors"
                    >
                      <span className="material-symbols-outlined text-sm">logout</span>
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </header>

      {/* Mobile Search Modal (Full-screen) */}
      {showMobileSearch && (
        <div className="fixed inset-0 z-[100] bg-surface flex flex-col h-[100dvh] overflow-hidden animate-fadeUp text-xs">
          {/* Header */}
          <div className="h-[64px] border-b border-outline-variant/30 px-4 flex items-center justify-between shrink-0">
            <button 
              onClick={() => setShowMobileSearch(false)}
              className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <span className="font-bold text-sm text-on-surface">Tìm kiếm chỗ ở</span>
            <div className="w-10"></div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-grow overflow-y-auto p-5 space-y-6 pb-28">
            {/* Calendar */}
            <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-4 shadow-sm space-y-4">
              <h4 className="font-bold text-xs text-on-surface flex items-center gap-1.5 border-b border-outline-variant/20 pb-2">
                <span className="material-symbols-outlined text-primary text-sm">calendar_month</span>
                Chọn ngày nhận/trả phòng
              </h4>
              <div className="text-xs font-semibold text-primary">
                {!localCheckIn ? 'Vui lòng chọn ngày nhận phòng' : 
                 !localCheckOut ? `Nhận: ${formatDate(localCheckIn)} - Chọn ngày trả` : 
                 `Thời gian: ${formatDate(localCheckIn)} - ${formatDate(localCheckOut)}`}
              </div>
              <div className="space-y-6 p-2 border border-outline-variant/20 rounded-xl bg-surface/30">
                {renderMonth(0)}
                {renderMonth(1)}
              </div>
            </div>

            {/* Guests */}
            <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-4 shadow-sm space-y-4">
              <h4 className="font-bold text-xs text-on-surface flex items-center gap-1.5 border-b border-outline-variant/20 pb-2">
                <span className="material-symbols-outlined text-primary text-sm">group</span>
                Số lượng khách
              </h4>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-xs text-on-surface">Người lớn</span>
                    <span className="text-[10px] text-on-surface-variant">Từ 13 tuổi trở lên</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleGuestChange('adults', 'dec')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">-</button>
                    <span className="font-bold text-sm w-4 text-center">{adults}</span>
                    <button onClick={() => handleGuestChange('adults', 'inc')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">+</button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-xs text-on-surface">Trẻ em</span>
                    <span className="text-[10px] text-on-surface-variant">Từ 2 - 12 tuổi</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleGuestChange('children', 'dec')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">-</button>
                    <span className="font-bold text-sm w-4 text-center">{children}</span>
                    <button onClick={() => handleGuestChange('children', 'inc')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">+</button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-xs text-on-surface">Em bé</span>
                    <span className="text-[10px] text-on-surface-variant">Dưới 2 tuổi</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleGuestChange('infants', 'dec')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">-</button>
                    <span className="font-bold text-sm w-4 text-center">{infants}</span>
                    <button onClick={() => handleGuestChange('infants', 'inc')} className="w-11 h-11 rounded-full border border-outline-variant flex items-center justify-center font-bold text-base hover:bg-surface-container-low">+</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="absolute bottom-0 left-0 right-0 border-t border-outline-variant/30 bg-surface-container-lowest px-5 py-4 pb-safe flex items-center justify-between gap-4 shrink-0 shadow-lg">
            <button 
              onClick={handleMobileClearAll} 
              className="text-xs font-bold text-on-surface-variant hover:text-primary transition-colors underline select-none"
            >
              Xóa tất cả
            </button>
            <button 
              onClick={handleApplySearch}
              className="flex-grow bg-primary text-on-primary py-3.5 px-6 rounded-xl font-extrabold text-xs shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-sm font-bold">search</span>
              Tìm kiếm chỗ ở
            </button>
          </div>
        </div>
      )}
    </>
  );
}
