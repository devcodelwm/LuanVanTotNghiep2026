import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import { useCart } from '../contexts/useCart';
import { useNotification } from '../contexts/useNotification';
import { homestayTypeService, userService } from '../services';
import { getStoredSearchState, saveStoredSearchState } from '../hooks';
import { formatDateVi, parseVietnamDate, toIsoDateString } from '../utils/date';
import CalendarMonth from './calendar/CalendarMonth';
import { CartIcon, Logo, NavLinks, ProfileButton } from './layout/Header';
import ProfileDropdown from './ProfileDropdown';

const Counter = ({ label, subLabel, value, onDecrease, onIncrease, min = 0 }) => (
  <div className="flex items-center justify-between">
    <div>
      <div className="text-sm font-bold text-on-surface">{label}</div>
      <div className="text-xs text-on-surface-variant">{subLabel}</div>
    </div>
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onDecrease}
        disabled={value <= min}
        className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface disabled:opacity-30"
      >
        <span className="material-symbols-outlined text-base">remove</span>
      </button>
      <span className="w-5 text-center text-sm font-bold">{value}</span>
      <button
        type="button"
        onClick={onIncrease}
        className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface"
      >
        <span className="material-symbols-outlined text-base">add</span>
      </button>
    </div>
  </div>
);

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useNotification();
  const { isLoggedIn, userEmail, userName, userRole } = useAuth();
  const { cartItems } = useCart();

  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const mobileSearchRef = useRef(null);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeSearchPanel, setActiveSearchPanel] = useState(null);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [calendarBaseDate, setCalendarBaseDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [searchDraft, setSearchDraft] = useState(() => {
    const state = getStoredSearchState();
    return {
      checkIn: parseVietnamDate(state.checkIn),
      checkOut: parseVietnamDate(state.checkOut),
      adults: Math.max(1, Number(state.adults ?? 1)),
      children: Number(state.children || 0),
      infants: Number(state.infants || 0),
      category: state.category || '',
      minPrice: state.minPrice ?? '',
      maxPrice: state.maxPrice ?? '',
      minRating: state.minRating || 'all',
      amenities: Array.isArray(state.amenities) ? state.amenities : []
    };
  });
  const [avatar, setAvatar] = useState('');

  const loaiHomestays = useMemo(() => homestayTypeService.getLoaiHomestays(), []);
  const isHomePage = location.pathname === '/';
  const isAdminPage = location.pathname.startsWith('/admin');
  const isManagerPage = location.pathname.startsWith('/manager');
  const isRoomDetailPage = location.pathname.startsWith('/room/') || location.pathname.startsWith('/homestay/');
  const isLoginPage = location.pathname.startsWith('/login');
  const isBookingsPage = location.pathname.startsWith('/bookings');
  const isProfilePage = location.pathname.startsWith('/profile');
  const isCheckoutPage = location.pathname.startsWith('/checkout');
  const isCartPage = location.pathname.startsWith('/cart');
  const isFavoritesPage = isHomePage && location.search.includes('view=favorites');
  const showSearchBar = !isAdminPage && !isManagerPage && !isRoomDetailPage && !isLoginPage && !isBookingsPage && !isFavoritesPage && !isProfilePage && !isCheckoutPage && !isCartPage;
  const showCart = !isAdminPage && !isManagerPage && !isLoginPage;
  const guestCount = searchDraft.adults + searchDraft.children + searchDraft.infants;
  const initials = (userName || 'U').trim().charAt(0).toUpperCase() || 'U';

  const amenities = [
    { value: 'wifi', label: 'Wifi' },
    { value: 'pool', label: 'H\u1ed3 b\u01a1i' },
    { value: 'kitchen', label: 'B\u1ebfp' },
    { value: 'parking', label: '\u0110\u1ed7 xe' },
    { value: 'ac', label: '\u0110i\u1ec1u h\u00f2a' },
    { value: 'gym', label: 'Gym' }
  ];

  useEffect(() => {
    setAvatar(userService.getAvatar(userEmail || 'guest@homer.com'));
  }, [userEmail]);

  useEffect(() => {
    const handleAvatarUpdate = (event) => {
      if (typeof event.detail === 'string') {
        setAvatar(event.detail);
      }
    };

    window.addEventListener('homer-avatar-update', handleAvatarUpdate);
    return () => window.removeEventListener('homer-avatar-update', handleAvatarUpdate);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setActiveSearchPanel(null);
      }
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(event.target)) {
        setIsMobileSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isMobileSearchOpen) return;

    const state = getStoredSearchState();
    setSearchDraft((current) => ({
      ...current,
      checkIn: parseVietnamDate(state.checkIn) || current.checkIn,
      checkOut: parseVietnamDate(state.checkOut) || current.checkOut,
      adults: Math.max(1, Number(state.adults ?? current.adults ?? 1)),
      children: Number(state.children ?? current.children ?? 0),
      infants: Number(state.infants ?? current.infants ?? 0),
      category: state.category || current.category || '',
      minPrice: state.minPrice ?? current.minPrice,
      maxPrice: state.maxPrice ?? current.maxPrice,
      minRating: state.minRating || current.minRating,
      amenities: Array.isArray(state.amenities) ? state.amenities : current.amenities
    }));
  }, [isMobileSearchOpen]);

  useEffect(() => {
    const handleSearchTrigger = () => {
      const state = getStoredSearchState();
      setSearchDraft((current) => ({
        ...current,
        checkIn: parseVietnamDate(state.checkIn),
        checkOut: parseVietnamDate(state.checkOut),
        adults: Math.max(1, Number(state.adults ?? current.adults ?? 1)),
        children: Number(state.children ?? current.children ?? 0),
        infants: Number(state.infants ?? current.infants ?? 0),
        category: state.category || current.category || '',
        minPrice: state.minPrice ?? current.minPrice,
        maxPrice: state.maxPrice ?? current.maxPrice,
        minRating: state.minRating || current.minRating,
        amenities: Array.isArray(state.amenities) ? state.amenities : current.amenities
      }));
    };

    window.addEventListener('homer-search-trigger', handleSearchTrigger);
    return () => window.removeEventListener('homer-search-trigger', handleSearchTrigger);
  }, []);

  const persistSearch = () => {
    const checkIn = toIsoDateString(searchDraft.checkIn);
    const checkOut = toIsoDateString(searchDraft.checkOut);

    if (Boolean(checkIn) !== Boolean(checkOut)) {
      showToast('Vui lòng chọn đầy đủ ngày nhận và ngày trả phòng.', 'error');
      return;
    }

    if (checkIn && checkOut && checkOut <= checkIn) {
      showToast('Ngày trả phòng phải sau ngày nhận ít nhất 1 đêm.', 'error');
      return;
    }

    const nextState = {
      checkIn,
      checkOut,
      adults: searchDraft.adults,
      children: searchDraft.children,
      infants: searchDraft.infants,
      category: searchDraft.category,
      minPrice: searchDraft.minPrice === '' ? undefined : Number(searchDraft.minPrice),
      maxPrice: searchDraft.maxPrice === '' ? undefined : Number(searchDraft.maxPrice),
      minRating: searchDraft.minRating,
      amenities: searchDraft.amenities
    };

    saveStoredSearchState(nextState);
    setActiveSearchPanel(null);
    setIsMobileSearchOpen(false);
    showToast('\u0110\u00e3 \u00e1p d\u1ee5ng t\u00ecm ki\u1ebfm');

    if (isHomePage) {
      window.dispatchEvent(new CustomEvent('homer-search-trigger'));
    } else {
      navigate('/');
    }
  };

  const updateGuest = (field, delta) => {
    setSearchDraft((current) => {
      const minVal = field === 'adults' ? 1 : 0;
      return {
        ...current,
        [field]: Math.max(minVal, Number(current[field] || 0) + delta)
      };
    });
  };
 
  const clearSearch = () => {
    setSearchDraft({
      checkIn: null,
      checkOut: null,
      adults: 1,
      children: 0,
      infants: 0,
      category: '',
      minPrice: '',
      maxPrice: '',
      minRating: 'all',
      amenities: []
    });
  };
 
  const handleDateClick = (date) => {
    const nextDate = new Date(date);
    nextDate.setHours(0, 0, 0, 0);
    const timeVal = nextDate.getTime();
 
    setSearchDraft((current) => {
      const currentInTime = current.checkIn ? parseVietnamDate(current.checkIn)?.setHours(0, 0, 0, 0) : null;
      const currentOutTime = current.checkOut ? parseVietnamDate(current.checkOut)?.setHours(0, 0, 0, 0) : null;
 
      // Click to deselect
      if (currentInTime && timeVal === currentInTime) {
        return { ...current, checkIn: null, checkOut: null };
      }
      if (currentOutTime && timeVal === currentOutTime) {
        return { ...current, checkIn: null, checkOut: null };
      }
 
      // If both check-in and check-out are selected and user clicks a new date
      if (currentInTime && currentOutTime) {
        return { ...current, checkIn: nextDate, checkOut: null };
      }
 
      // If only check-in is selected
      if (currentInTime && !currentOutTime) {
        if (timeVal < currentInTime) {
          return { ...current, checkIn: nextDate };
        }
        return { ...current, checkOut: nextDate };
      }
 
      // If nothing is selected
      return { ...current, checkIn: nextDate, checkOut: null };
    });
  };

  const renderCalendarMonth = (monthOffset = 0) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = new Date(today);
    maxDate.setMonth(maxDate.getMonth() + 3);

    const monthNames = [
      'Tháng 1 năm', 'Tháng 2 năm', 'Tháng 3 năm', 'Tháng 4 năm', 'Tháng 5 năm', 'Tháng 6 năm',
      'Tháng 7 năm', 'Tháng 8 năm', 'Tháng 9 năm', 'Tháng 10 năm', 'Tháng 11 năm', 'Tháng 12 năm'
    ];

    const getHeaderDayState = (date) => {
      const value = date.getTime();
      const disabled = date < today || date > maxDate;
      const isCheckIn = searchDraft.checkIn && value === searchDraft.checkIn.getTime();
      const isCheckOut = searchDraft.checkOut && value === searchDraft.checkOut.getTime();
      const inRange = searchDraft.checkIn && searchDraft.checkOut && date > searchDraft.checkIn && date < searchDraft.checkOut;

      return {
        disabled,
        selectable: !disabled,
        className: [
          'h-8 w-8 rounded-full text-xs font-semibold transition-colors',
          disabled ? 'text-on-surface-variant/30 cursor-not-allowed' : 'hover:bg-surface-container-high',
          isCheckIn || isCheckOut ? 'bg-primary text-on-primary hover:bg-primary' : '',
          inRange ? 'bg-primary-fixed text-primary rounded-none' : ''
        ].join(' ')
      };
    };

    return (
      <CalendarMonth
        baseDate={calendarBaseDate}
        monthOffset={monthOffset}
        monthLabels={monthNames}
        dayComponent="button"
        getDayState={getHeaderDayState}
        onDayClick={handleDateClick}
        rootClassName="min-w-[245px]"
        headerClassName="mb-3 text-center text-sm font-bold text-on-surface"
        monthLabelClassName="font-bold"
        weekdaysClassName="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-on-surface-variant mb-2"
        gridClassName="grid grid-cols-7 gap-1 justify-items-center"
        spacerClassName="h-8"
      />
    );
  };
  const navLinkClass = (path) => [
    'text-sm font-semibold transition-colors hover:text-primary',
    location.pathname === path ? 'text-primary' : 'text-on-surface'
  ].join(' ');

  const handleOpenCart = () => {
    navigate('/cart');
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#f8f9ff] border-b border-outline-variant/30">
        <div className="h-[84px] px-margin-mobile md:px-margin-desktop flex items-center gap-6">
          <Logo
            onHomeClick={(e) => {
              if (location.pathname === '/' && !location.search) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />

          <NavLinks userRole={userRole} navLinkClass={navLinkClass} />

          {showSearchBar ? (
            <div ref={searchRef} className="hidden md:block shrink min-w-0 ml-2">
              <div className="relative w-[min(720px,50vw)] min-w-[580px]">
                <div className="h-[60px] bg-surface-container-lowest border border-outline-variant rounded-full shadow-md flex items-stretch overflow-visible">
                  <button
                    type="button"
                    onClick={() => setActiveSearchPanel(activeSearchPanel === 'checkin' ? null : 'checkin')}
                    className="flex-1 min-w-0 px-5 text-left hover:bg-surface-container rounded-l-full transition-colors flex flex-col justify-center"
                  >
                    <div className="text-[15px] font-extrabold text-on-surface leading-tight whitespace-nowrap">Nh&#7853;n ph&#242;ng</div>
                    <div className="text-[16px] leading-tight text-on-surface-variant truncate">{formatDateVi(searchDraft.checkIn, 'Thêm ngày')}</div>
                  </button>
                  <div className="w-px bg-outline-variant/70" />
                  <button
                    type="button"
                    onClick={() => setActiveSearchPanel(activeSearchPanel === 'checkout' ? null : 'checkout')}
                    className="flex-1 min-w-0 px-5 text-left hover:bg-surface-container transition-colors flex flex-col justify-center"
                  >
                    <div className="text-[15px] font-extrabold text-on-surface leading-tight whitespace-nowrap">Tr&#7843; ph&#242;ng</div>
                    <div className="text-[16px] leading-tight text-on-surface-variant truncate">{formatDateVi(searchDraft.checkOut, 'Thêm ngày')}</div>
                  </button>
                  <div className="w-px bg-outline-variant/70" />
                  <button
                    type="button"
                    onClick={() => setActiveSearchPanel(activeSearchPanel === 'guests' ? null : 'guests')}
                    className="w-[160px] px-4 text-left hover:bg-surface-container transition-colors flex flex-col justify-center"
                  >
                    <div className="text-[15px] font-extrabold text-on-surface leading-tight whitespace-nowrap">Kh&#225;ch</div>
                    <div className={`text-[16px] leading-tight truncate ${guestCount > 0 ? 'font-extrabold text-on-surface' : 'text-on-surface-variant'}`}>
                      {guestCount > 0 ? `${guestCount} kh\u00e1ch` : 'Th\u00eam kh\u00e1ch'}
                    </div>
                  </button>
                  <div className="w-px bg-outline-variant/70" />
                  <div className="w-[70px] flex items-center justify-center">
                  <button
                    type="button"
                    onClick={persistSearch}
                    className="w-[46px] h-[46px] rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors"
                  >
                    <span className="material-symbols-outlined text-[28px]">search</span>
                  </button>
                  </div>
                </div>

                {(activeSearchPanel === 'checkin' || activeSearchPanel === 'checkout') ? (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-5 z-50 w-[650px] max-w-[calc(100vw-32px)]">
                    <div className="flex items-center justify-between mb-4">
                      <button
                        type="button"
                        onClick={() => setCalendarBaseDate((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                        className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined">chevron_left</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalendarBaseDate((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                        className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      {renderCalendarMonth(0)}
                      {renderCalendarMonth(1)}
                    </div>
                    <div className="mt-5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchDraft((current) => {
                            const resetDraft = {
                              ...current,
                              checkIn: null,
                              checkOut: null
                            };
                            const nextState = {
                              checkIn: null,
                              checkOut: null,
                              adults: resetDraft.adults,
                              children: resetDraft.children,
                              infants: resetDraft.infants,
                              category: resetDraft.category,
                              minPrice: resetDraft.minPrice === '' ? undefined : Number(resetDraft.minPrice),
                              maxPrice: resetDraft.maxPrice === '' ? undefined : Number(resetDraft.maxPrice),
                              minRating: resetDraft.minRating,
                              amenities: resetDraft.amenities
                            };
                            saveStoredSearchState(nextState);
                            setActiveSearchPanel(null);
                            setIsMobileSearchOpen(false);
                            showToast('Đã xóa bộ lọc ngày');
                            if (location.pathname === '/') {
                              window.dispatchEvent(new CustomEvent('homer-search-trigger'));
                            } else {
                              navigate('/');
                            }
                            return resetDraft;
                          });
                        }}
                        className="flex-1 py-3 rounded-xl border border-outline-variant text-sm font-bold text-primary hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        Xóa ngày
                      </button>
                      <button 
                        type="button" 
                        onClick={persistSearch} 
                        className="flex-1 py-3 rounded-xl bg-primary text-on-primary text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Xác nhận
                      </button>
                    </div>
                  </div>
                ) : null}

                {activeSearchPanel === 'guests' ? (
                  <div className="absolute right-0 top-full mt-3 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-5 z-50 w-[310px]">
                    <div className="flex flex-col gap-4">
                      <Counter label={'Người lớn'} subLabel={'Từ đủ 16 tuổi trở lên'} value={searchDraft.adults} onDecrease={() => updateGuest('adults', -1)} onIncrease={() => updateGuest('adults', 1)} min={1} />
                      <Counter label={'Trẻ em'} subLabel={'Từ 2 đến 15 tuổi'} value={searchDraft.children} onDecrease={() => updateGuest('children', -1)} onIncrease={() => updateGuest('children', 1)} />
                      <Counter label={'Em bé'} subLabel={'Dưới 2 tuổi'} value={searchDraft.infants} onDecrease={() => updateGuest('infants', -1)} onIncrease={() => updateGuest('infants', 1)} />
                      <div className="flex items-center gap-3 mt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSearchDraft((current) => {
                              const resetDraft = {
                                ...current,
                                adults: 1,
                                children: 0,
                                infants: 0
                              };
                              const nextState = {
                                checkIn: toIsoDateString(resetDraft.checkIn),
                                checkOut: toIsoDateString(resetDraft.checkOut),
                                adults: 1,
                                children: 0,
                                infants: 0,
                                category: resetDraft.category,
                                minPrice: resetDraft.minPrice === '' ? undefined : Number(resetDraft.minPrice),
                                maxPrice: resetDraft.maxPrice === '' ? undefined : Number(resetDraft.maxPrice),
                                minRating: resetDraft.minRating,
                                amenities: resetDraft.amenities
                              };
                              saveStoredSearchState(nextState);
                              setActiveSearchPanel(null);
                              setIsMobileSearchOpen(false);
                              showToast('Đã xóa bộ lọc khách');
                              if (location.pathname === '/') {
                                window.dispatchEvent(new CustomEvent('homer-search-trigger'));
                              } else {
                                navigate('/');
                              }
                              return resetDraft;
                            });
                          }}
                          className="flex-1 py-3 rounded-xl border border-outline-variant text-sm font-bold text-primary hover:bg-surface-container transition-colors cursor-pointer"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={persistSearch}
                          className="flex-1 py-3 rounded-xl bg-primary text-on-primary text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          Tìm kiếm
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : <div className="flex-1" />}

          <div className="ml-auto flex items-center gap-5 min-w-0 shrink-0">
            {showSearchBar ? (
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen(true)}
                className="md:hidden h-10 px-3 rounded-full border border-outline-variant bg-surface-container-lowest flex items-center gap-2 text-left"
              >
                <span className="material-symbols-outlined text-primary text-xl">search</span>
                <span className="flex flex-col leading-tight">
                  <span className="text-xs font-bold text-on-surface">{'T\u00ecm ph\u00f2ng'}</span>
                  <span className="text-[10px] text-on-surface-variant">{guestCount > 0 ? `${guestCount} kh\u00e1ch` : 'Ng\u00e0y, kh\u00e1ch'}</span>
                </span>
              </button>
            ) : null}

            {showCart ? <CartIcon count={cartItems.length} onClick={handleOpenCart} /> : null}

            <div ref={profileRef} className="relative">
              <ProfileButton
                isLoggedIn={isLoggedIn}
                userName={userName}
                userEmail={userEmail}
                avatar={avatar}
                initials={initials}
                onClick={() => setIsProfileOpen((open) => !open)}
              />
              <ProfileDropdown isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
            </div>
          </div>
        </div>
      </header>

      {isMobileSearchOpen ? (
        <div className="fixed inset-0 z-[90] bg-on-surface/40 backdrop-blur-sm p-4 md:hidden">
          <div ref={mobileSearchRef} className="bg-surface-container-lowest rounded-2xl shadow-2xl h-full overflow-y-auto flex flex-col animate-fadeUp">
            <div className="sticky top-0 bg-surface-container-lowest border-b border-outline-variant/30 p-4 flex items-center justify-between">
              <div className="font-black text-on-surface">{'T\u00ecm ki\u1ebfm'}</div>
              <button type="button" onClick={() => setIsMobileSearchOpen(false)} className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-4 space-y-5">
              <section>
                <div className="mb-3 text-xs font-black uppercase text-on-surface-variant">{'Ng\u00e0y l\u01b0u tr\u00fa'}</div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-xl border border-outline-variant px-3 py-2">
                    <div className="text-[10px] font-bold text-on-surface-variant">{'Nh\u1eadn ph\u00f2ng'}</div>
                    <div className="text-sm font-bold">{formatDateVi(searchDraft.checkIn, 'Chưa chọn')}</div>
                  </div>
                  <div className="rounded-xl border border-outline-variant px-3 py-2">
                    <div className="text-[10px] font-bold text-on-surface-variant">{'Tr\u1ea3 ph\u00f2ng'}</div>
                    <div className="text-sm font-bold">{formatDateVi(searchDraft.checkOut, 'Chưa chọn')}</div>
                  </div>
                </div>
                {renderCalendarMonth(0)}
              </section>

              <section className="space-y-4">
                <div className="text-xs font-black uppercase text-on-surface-variant">{'Khách'}</div>
                <Counter label={'Người lớn'} subLabel={'Từ đủ 16 tuổi trở lên'} value={searchDraft.adults} onDecrease={() => updateGuest('adults', -1)} onIncrease={() => updateGuest('adults', 1)} min={1} />
                <Counter label={'Trẻ em'} subLabel={'Từ 2 đến 15 tuổi'} value={searchDraft.children} onDecrease={() => updateGuest('children', -1)} onIncrease={() => updateGuest('children', 1)} />
                <Counter label={'Em bé'} subLabel={'Dưới 2 tuổi'} value={searchDraft.infants} onDecrease={() => updateGuest('infants', -1)} onIncrease={() => updateGuest('infants', 1)} />
              </section>

              <section className="space-y-3">
                <div className="text-xs font-black uppercase text-on-surface-variant">{'B\u1ed9 l\u1ecdc'}</div>
                <select
                  value={searchDraft.category}
                  onChange={(event) => setSearchDraft((current) => ({ ...current, category: event.target.value }))}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm"
                >
                  <option value="">{'T\u1ea5t c\u1ea3 lo\u1ea1i homestay'}</option>
                  {loaiHomestays.map((type) => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min="0"
                    placeholder={'Gi\u00e1 t\u1eeb'}
                    value={searchDraft.minPrice}
                    onChange={(event) => setSearchDraft((current) => ({ ...current, minPrice: event.target.value }))}
                    className="rounded-xl border border-outline-variant px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder={'Gi\u00e1 \u0111\u1ebfn'}
                    value={searchDraft.maxPrice}
                    onChange={(event) => setSearchDraft((current) => ({ ...current, maxPrice: event.target.value }))}
                    className="rounded-xl border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {['all', '3.0', '3.5', '4.0', '4.5', '4.8'].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setSearchDraft((current) => ({ ...current, minRating: rating }))}
                      className={[
                        'px-3 py-1.5 rounded-full border text-xs font-bold',
                        searchDraft.minRating === rating ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant text-on-surface'
                      ].join(' ')}
                    >
                      {rating === 'all' ? 'T\u1ea5t c\u1ea3' : `${rating}+`}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {amenities.map((item) => (
                    <label key={item.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={searchDraft.amenities.includes(item.value)}
                        onChange={() => setSearchDraft((current) => ({
                          ...current,
                          amenities: current.amenities.includes(item.value)
                            ? current.amenities.filter((value) => value !== item.value)
                            : [...current.amenities, item.value]
                        }))}
                        className="rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </section>
            </div>

            <div className="sticky bottom-0 mt-auto bg-surface-container-lowest border-t border-outline-variant/30 p-4 flex items-center gap-3">
              <button type="button" onClick={clearSearch} className="px-4 py-3 rounded-xl text-sm font-bold text-primary hover:bg-surface-container">{'X\u00f3a'}</button>
              <button type="button" onClick={persistSearch} className="flex-1 px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-black">{'T\u00ecm ki\u1ebfm'}</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Header;


