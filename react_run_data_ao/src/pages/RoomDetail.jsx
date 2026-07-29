import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import HomerAPI from '../utils/HomerAPI';

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, isLoggedIn } = useAuth();
  const { searchState, updateSearchState } = useBooking();

  // Core Room State
  const [room, setRoom] = useState(null);
  const [activeBookings, setActiveBookings] = useState([]);
  const [favorites, setFavorites] = useState({});
  const [reviews, setReviews] = useState([]);

  // Local Picker States
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [hoveredDate, setHoveredDate] = useState(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [showCardCalendar, setShowCardCalendar] = useState(false);

  // Lightbox & Modal UI States
  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [toastMessage, setToastMessage] = useState('');

  // Step 1 Form: Customer Info
  const [isSelfBooking, setIsSelfBooking] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerNation, setCustomerNation] = useState('Việt Nam');
  const [arrivalTime, setArrivalTime] = useState('14:00');
  const [specialRequest, setSpecialRequest] = useState('');

  // Step 2 Form: Promo & Deposit
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [depositPercent, setDepositPercent] = useState(100); // 30% to 100%
  const [customDepositInput, setCustomDepositInput] = useState('');

  // Step 3 Form: Payment Method
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer'); // visa_master, bank_transfer, e_wallet

  // Step 4 Form: Receipt Confirmation
  const [generatedBookingCode, setGeneratedBookingCode] = useState('');
  const [successBookingData, setSuccessBookingData] = useState(null);

  // Sync details
  useEffect(() => {
    const loadedRooms = HomerAPI.getRooms();
    const r = loadedRooms.find(item => String(item.id) === String(id));
    if (!r) {
      navigate('/');
      return;
    }
    setRoom(r);

    // Sync bookings & reviews
    const allB = HomerAPI.getBookings();
    setActiveBookings(allB);

    const allRev = HomerAPI.getReviews().filter(rev => String(rev.roomId) === String(id) && !rev.violated);
    setReviews(allRev);

    // Sync favorites
    if (isLoggedIn && currentUser?.email) {
      try {
        const savedFavs = JSON.parse(localStorage.getItem(`homer_favorites_${currentUser.email}`) || '{}');
        setFavorites(savedFavs);
      } catch (e) {}
    } else {
      setFavorites({});
    }

    // Initialize checkIn/checkOut from global Search State
    if (searchState.checkIn) setCheckIn(new Date(searchState.checkIn));
    if (searchState.checkOut) setCheckOut(new Date(searchState.checkOut));
  }, [id, searchState, currentUser, navigate]);

  // Sync profile details into Form Step 1
  useEffect(() => {
    if (isSelfBooking && isLoggedIn && currentUser) {
      setCustomerName(currentUser.name || '');
      setCustomerEmail(currentUser.email || '');
      
      const profile = HomerAPI.getUserProfile(currentUser.email);
      setCustomerPhone(profile.phone || '');
      setCustomerNation(profile.nation || 'Việt Nam');
    } else if (!isSelfBooking) {
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setCustomerNation('Việt Nam');
    }
  }, [isSelfBooking, isLoggedIn, currentUser]);

  // Pricing calculations
  const getNightsCount = () => {
    if (!checkIn || !checkOut) return 0;
    const diff = checkOut.getTime() - checkIn.getTime();
    return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)));
  };

  const basePrice = getNightsCount() * (room?.price || 0);
  const serviceFee = Math.round(basePrice * 0.08);
  const rawTotal = basePrice + serviceFee;

  // Coupon calculations
  const getDiscountAmount = () => {
    if (!appliedCoupon) return 0;
    const disc = Math.round((rawTotal * appliedCoupon.discount) / 100);
    if (appliedCoupon.maxDiscount && disc > appliedCoupon.maxDiscount) {
      return appliedCoupon.maxDiscount;
    }
    return disc;
  };

  const grandTotal = rawTotal - getDiscountAmount();
  const depositAmount = Math.round((grandTotal * depositPercent) / 100);

  // Sync custom money input to deposit percent and grand total
  useEffect(() => {
    if (grandTotal > 0) {
      const amt = Math.round((grandTotal * depositPercent) / 100);
      setCustomDepositInput(amt.toLocaleString('vi-VN'));
    }
  }, [depositPercent, grandTotal]);

  const handleCustomDepositChange = (e) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    if (!rawVal) {
      setCustomDepositInput('');
      return;
    }
    const val = parseInt(rawVal, 10);
    setCustomDepositInput(val.toLocaleString('vi-VN'));

    const pct = Math.round((val / grandTotal) * 100);
    setDepositPercent(Math.min(100, Math.max(30, pct)));
  };

  const handleCustomDepositBlur = () => {
    const rawVal = customDepositInput.replace(/\D/g, '');
    const val = parseInt(rawVal, 10) || 0;
    
    const minAmt = Math.round((grandTotal * 30) / 100);
    const maxAmt = grandTotal;

    if (val < minAmt) {
      showToast(`Số tiền cọc tối thiểu là 30% (${minAmt.toLocaleString('vi-VN')}đ)!`);
      setDepositPercent(30);
      setCustomDepositInput(minAmt.toLocaleString('vi-VN'));
    } else if (val > maxAmt) {
      showToast(`Số tiền cọc tối đa là 100% (${maxAmt.toLocaleString('vi-VN')}đ)!`);
      setDepositPercent(100);
      setCustomDepositInput(maxAmt.toLocaleString('vi-VN'));
    } else {
      const pct = Math.round((val / grandTotal) * 100);
      setDepositPercent(pct);
      setCustomDepositInput(val.toLocaleString('vi-VN'));
    }
  };

  if (!room) return null;

  // Favorite toggle
  const toggleFavorite = () => {
    if (!isLoggedIn) {
      localStorage.setItem('homer_redirect_after_login', window.location.pathname);
      navigate('/login');
      return;
    }
    const email = currentUser.email;
    const newFavs = { ...favorites, [room.id]: !favorites[room.id] };
    localStorage.setItem(`homer_favorites_${email}`, JSON.stringify(newFavs));
    setFavorites(newFavs);

    // dispatch storage update event
    window.dispatchEvent(new Event('storage-update'));
  };

  // Helper date parsing
  const parseYYYYMMDD = (str) => {
    const parts = str.split('-');
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    d.setHours(0,0,0,0);
    return d;
  };

  // Check Availability
  const isDateUnavailable = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    const startMs = date.getTime();

    // Check bookings
    const isBooked = activeBookings.some(b => {
      if (String(b.roomId) !== String(room.id)) return false;
      if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
      const bStart = new Date(b.checkIn || b.checkin);
      const bEnd = new Date(b.checkOut || b.checkout);
      bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
      return (date >= bStart && date < bEnd); // checkout day can check in
    });
    if (isBooked) return true;

    // Check room bookedDates static
    const isStaticBooked = (room.bookedDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (date >= rStart && date < rEnd);
    });
    if (isStaticBooked) return true;

    // Check room maintenanceDates
    const isMaint = (room.maintenanceDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (date >= rStart && date < rEnd); // Maintenance end day is free for checkout
    });
    if (isMaint) return true;

    return false;
  };

  const isCalendarDayDisabled = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    if (checkIn && date.getTime() === checkIn.getTime()) {
      return false; // Always allow clicking current check-in to deselect
    }
    if (checkOut && date.getTime() === checkOut.getTime()) {
      return false; // Always allow clicking current check-out to deselect
    }

    const isUnavailable = isDateUnavailable(date);

    if (!checkIn && !checkOut) {
      return isUnavailable;
    }
    
    if (checkIn && !checkOut) {
      if (date < checkIn) return isUnavailable;
      let temp = new Date(checkIn);
      while (temp < date) {
        if (isDateUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (!checkIn && checkOut) {
      if (date > checkOut) return isUnavailable;
      let temp = new Date(date);
      while (temp < checkOut) {
        if (isDateUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (checkIn && checkOut) {
      return isUnavailable;
    }

    return false;
  };

  // Calendar Day Clicks
  const handleDayClick = (date) => {
    // 1. If clicking check-in or check-out day, deselect both
    if ((checkIn && date.getTime() === checkIn.getTime()) || (checkOut && date.getTime() === checkOut.getTime())) {
      setCheckIn(null);
      setCheckOut(null);
      return;
    }

    if (isCalendarDayDisabled(date)) return;

    if (!checkIn && !checkOut) {
      setCheckIn(date);
    } else if (checkIn && !checkOut) {
      if (date > checkIn) {
        setCheckOut(date);
        setShowCardCalendar(false);
      } else {
        setCheckIn(date);
      }
    } else if (!checkIn && checkOut) {
      if (date < checkOut) {
        setCheckIn(date);
        setShowCardCalendar(false);
      } else {
        setCheckIn(checkOut);
        setCheckOut(date);
        setShowCardCalendar(false);
      }
    } else if (checkIn && checkOut) {
      setCheckIn(date);
      setCheckOut(null);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };



  // Apply Promo Code
  const applyPromo = () => {
    setCouponError('');
    if (!couponCode.trim()) {
      setAppliedCoupon(null);
      return;
    }
    const coupons = HomerAPI.getCoupons();
    const target = coupons.find(c => c.code.toUpperCase() === couponCode.trim().toUpperCase());
    
    if (!target) {
      setCouponError('Mã giảm giá không tồn tại!');
      setAppliedCoupon(null);
      return;
    }

    if (rawTotal < target.minPrice) {
      setCouponError(`Mã yêu cầu đơn phòng tối thiểu ${target.minPrice.toLocaleString('vi-VN')}đ!`);
      setAppliedCoupon(null);
      return;
    }

    const nowStr = new Date().toISOString().substring(0, 10);
    if (target.startDate && nowStr < target.startDate) {
      setCouponError(`Mã giảm giá chỉ có hiệu lực từ ngày ${new Date(target.startDate).toLocaleDateString('vi-VN')}!`);
      setAppliedCoupon(null);
      return;
    }

    if (target.endDate && nowStr > target.endDate) {
      setCouponError('Mã giảm giá đã hết hạn sử dụng!');
      setAppliedCoupon(null);
      return;
    }

    if (target.limit && parseInt(target.limit) > 0) {
      const activeBookings = HomerAPI.getBookings();
      const usageCount = activeBookings.filter(b => 
        b.discountCode === target.code && 
        b.status !== 'Đã hủy' && 
        b.status !== 'Yêu cầu hủy đã duyệt'
      ).length;
      
      if (usageCount >= parseInt(target.limit)) {
        setCouponError('Mã giảm giá đã đạt giới hạn số lượng sử dụng tối đa!');
        setAppliedCoupon(null);
        return;
      }
    }

    setAppliedCoupon(target);
  };

  // Submit Checkout Booking
  const handleBookingSubmit = () => {
    const bookingCode = 'HM-' + Math.floor(10000 + Math.random() * 90000);
    const email = currentUser?.email || 'guest@homer.com';

    const formatDateStr = (d) => {
      const offset = d.getTimezoneOffset();
      const local = new Date(d.getTime() - (offset * 60 * 1000));
      return local.toISOString().substring(0, 10);
    };

    const newBooking = {
      code: bookingCode,
      roomId: room.id,
      roomName: room.name,
      roomImage: room.image,
      checkIn: formatDateStr(checkIn),
      checkOut: formatDateStr(checkOut),
      nights: getNightsCount(),
      basePrice: basePrice,
      serviceFee: serviceFee,
      totalPrice: grandTotal,
      depositPaid: depositAmount,
      depositPercent: depositPercent,
      isFullyPaid: depositPercent === 100,
      discountCode: appliedCoupon ? appliedCoupon.code : '',
      discountAmount: getDiscountAmount(),
      customerName: customerName,
      customerPhone: customerPhone,
      customerEmail: customerEmail,
      customerNation: customerNation,
      arrivalTime: arrivalTime,
      specialRequest: specialRequest,
      paymentMethod: paymentMethod,
      paymentStatus: 'Đã cọc', // Or 'Đã thanh toán'
      status: 'Chờ xác nhận',
      createdAt: new Date().toISOString()
    };

    HomerAPI.createBooking(newBooking, email);

    // Save success data
    setGeneratedBookingCode(bookingCode);
    setSuccessBookingData(newBooking);
    
    // Move to step 4
    setCheckoutStep(4);
    
    // Clear picker selections
    setCheckIn(null);
    setCheckOut(null);
    updateSearchState({ checkIn: '', checkOut: '' });
  };

  // Build Calendar grid cells
  const getCalendarDays = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1; // Mon-Sun index
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days = [];
    
    // Blank days for offset
    for (let i = 0; i < offset; i++) {
      days.push(null);
    }

    // Days in month
    for (let i = 1; i <= totalDays; i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const nextMonth = () => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  };

  // Image Gallery configuration
  const images = (room.extraImages && room.extraImages.length > 0) ? room.extraImages : [room.image, room.image, room.image];

  return (
    <div className="pt-[100px] md:pt-[120px] pb-32 lg:pb-stack-lg max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop text-left">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] pointer-events-auto opacity-100 transition-all duration-300">
          <div className="flex items-center gap-3 bg-[#0b1c30] text-white px-5 py-3 rounded-full shadow-2xl text-xs font-semibold">
            <span className="material-symbols-outlined text-sm text-green-400">check_circle</span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs font-medium text-on-surface-variant/70 mb-4">
        <span className="hover:text-primary cursor-pointer" onClick={() => navigate('/')}>Trang chủ</span>
        <span className="material-symbols-outlined text-[12px] opacity-50">chevron_right</span>
        <span className="text-on-surface truncate">{room.name}</span>
      </nav>

      {/* Title & Review Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display-lg text-headline-md md:text-display-lg-mobile text-on-surface leading-tight font-extrabold">{room.name}</h1>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              <span className="font-semibold text-xs text-on-surface">{room.rating}</span>
              <span className="text-on-surface-variant/70 text-xs">({reviews.length} đánh giá)</span>
            </div>
            <span className="text-xs text-on-surface-variant/40">•</span>
            <div className="text-xs font-medium text-on-surface-variant/80">Tầng {room.floor}, Diện tích {room.area}m²</div>
          </div>
        </div>

        {/* Favorite Trigger */}
        <button 
          onClick={toggleFavorite}
          className="flex items-center gap-2 border border-outline-variant hover:bg-surface-container-low transition-all px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <span 
            className="material-symbols-outlined text-sm" 
            style={{ 
              fontVariationSettings: `'FILL' ${favorites[room.id] ? 1 : 0}`, 
              color: favorites[room.id] ? '#b90538' : 'currentColor' 
            }}
          >
            favorite
          </span>
          <span>{favorites[room.id] ? 'Đã yêu thích' : 'Lưu lại'}</span>
        </button>
      </div>

      {/* Image Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 h-[250px] md:h-[448px] rounded-3xl overflow-hidden mb-8 border border-outline-variant/30">
        <div 
          onClick={() => { setShowLightbox(true); setLightboxIndex(0); }}
          className="md:col-span-2 h-full overflow-hidden cursor-pointer hover:opacity-95 transition-opacity"
        >
          <img src={images[0] || room.image} alt={room.name} className="w-full h-full object-cover" />
        </div>
        <div 
          onClick={() => { setShowLightbox(true); setLightboxIndex(1); }}
          className="h-full overflow-hidden cursor-pointer hover:opacity-95 transition-opacity"
        >
          <img src={images[1] || room.image} alt={room.name} className="w-full h-full object-cover" />
        </div>
        <div 
          onClick={() => { setShowLightbox(true); setLightboxIndex(2); }}
          className="h-full overflow-hidden cursor-pointer hover:opacity-95 transition-opacity relative"
        >
          <img src={images[2] || room.image} alt={room.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-xs font-bold gap-1.5 select-none hover:bg-black/50 transition-colors">
            <span className="material-symbols-outlined text-[16px]">gallery_thumbnail</span>
            Xem tất cả ảnh
          </div>
        </div>
      </div>

      {/* Main Details and Booking Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Column: Details */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Spec details cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-outline-variant/20 pb-6">
            <div className="bg-surface-container-low border border-outline-variant/25 rounded-2xl p-4 flex flex-col gap-1">
              <span className="material-symbols-outlined text-primary text-[24px]">bed</span>
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Phòng ngủ</span>
              <span className="font-extrabold text-sm text-on-surface">{room.bedrooms} phòng</span>
            </div>
            <div className="bg-surface-container-low border border-outline-variant/25 rounded-2xl p-4 flex flex-col gap-1">
              <span className="material-symbols-outlined text-primary text-[24px]">bathtub</span>
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Phòng tắm</span>
              <span className="font-extrabold text-sm text-on-surface">{room.bathrooms} phòng</span>
            </div>
            <div className="bg-surface-container-low border border-outline-variant/25 rounded-2xl p-4 flex flex-col gap-1">
              <span className="material-symbols-outlined text-primary text-[24px]">square_foot</span>
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Diện tích</span>
              <span className="font-extrabold text-sm text-on-surface">{room.area} m²</span>
            </div>
            <div className="bg-surface-container-low border border-outline-variant/25 rounded-2xl p-4 flex flex-col gap-1">
              <span className="material-symbols-outlined text-primary text-[24px]">groups</span>
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Giới hạn khách</span>
              <span className="font-extrabold text-sm text-on-surface">Tối đa {room.maxGuests} người</span>
            </div>
          </div>

          {/* Description */}
          <div className="border-b border-outline-variant/20 pb-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-extrabold mb-3">Về căn hộ này</h2>
            <p className="text-on-surface-variant text-sm leading-relaxed whitespace-pre-line">{room.description}</p>
          </div>

          {/* Amenities Chips */}
          <div className="border-b border-outline-variant/20 pb-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-extrabold mb-4">Các tiện nghi được trang bị</h2>
            <div className="flex flex-wrap gap-2.5">
              {[
                { key: 'wifi', label: 'Wifi tốc độ cao', icon: 'wifi' },
                { key: 'ac', label: 'Điều hòa nhiệt độ', icon: 'ac_unit' },
                { key: 'kitchen', label: 'Bếp tiện nghi', icon: 'cooking' },
                { key: 'pool', label: 'Hồ bơi vô cực', icon: 'pool' },
                { key: 'gym', label: 'Phòng gym hiện đại', icon: 'fitness_center' },
                { key: 'parking', label: 'Chỗ đỗ xe miễn phí', icon: 'local_parking' }
              ].map(am => {
                const isEquipped = room.amenities.includes(am.key);
                return (
                  <div 
                    key={am.key} 
                    className={`flex items-center gap-2 border px-4 py-2.5 rounded-full text-xs font-semibold ${
                      isEquipped 
                        ? 'border-primary/20 bg-primary/5 text-primary' 
                        : 'border-outline-variant/30 text-on-surface-variant/40 line-through'
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">{am.icon}</span>
                    <span>{am.label}</span>
                  </div>
                );
              })}
            </div>
          </div>


          {/* Cancellation Rules */}
          <div className="bg-amber-50/50 border border-amber-200/50 rounded-3xl p-6">
            <h3 className="font-bold text-xs text-amber-800 uppercase tracking-wider mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm font-bold text-amber-700">info</span>
              Chính sách hủy đơn & hoàn cọc
            </h3>
            <ul className="text-xs text-amber-800/80 leading-relaxed list-disc list-inside space-y-1">
              <li>Hoàn trả 100% tiền cọc khi thực hiện yêu cầu hủy đơn tối thiểu <strong>7 ngày trước ngày nhận phòng</strong>.</li>
              <li>Hủy đơn dưới 7 ngày sẽ không được hoàn trả tiền cọc để hỗ trợ bồi thường chi phí chuẩn bị phòng.</li>
              <li>Số tiền cọc linh hoạt lựa chọn từ 30% đến 100% tổng hóa đơn.</li>
            </ul>
          </div>

          {/* Reviews list */}
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-extrabold mb-6 flex items-center gap-2">
              <span>Đánh giá khách hàng</span>
              <span className="text-xs bg-primary/10 border border-primary/20 text-primary font-bold px-2 py-0.5 rounded-full">{reviews.length}</span>
            </h2>
            
            {reviews.length === 0 ? (
              <div className="text-center py-12 border border-outline-variant/20 rounded-3xl text-on-surface-variant bg-surface-container-low/20">
                <span className="material-symbols-outlined text-[36px] mb-2 block opacity-50">chat_bubble</span>
                Chưa có đánh giá nào cho căn hộ này.
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map(rev => (
                  <div key={rev.id} className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 shadow-sm space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm overflow-hidden">
                          {(() => {
                            const latestAvatar = localStorage.getItem(`homer_avatar_${rev.email}`) || rev.avatar;
                            if (latestAvatar && latestAvatar.startsWith('data:image')) {
                              return <img src={latestAvatar} alt={rev.name} className="w-full h-full object-cover" />;
                            }
                            return latestAvatar || rev.name.charAt(0).toUpperCase();
                          })()}
                        </div>
                        <div>
                          <div className="font-bold text-xs text-on-surface">{rev.name}</div>
                          <div className="text-[10px] text-on-surface-variant/60">{new Date(rev.date).toLocaleDateString('vi-VN')}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 text-primary">
                        {[...Array(5)].map((_, i) => (
                          <span 
                            key={i} 
                            className="material-symbols-outlined text-sm"
                            style={{ fontVariationSettings: `'FILL' ${i < rev.stars ? 1 : 0}` }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">{rev.comment}</p>
                    
                    {/* Review images if any */}
                    {rev.images && rev.images.length > 0 && (
                      <div className="flex gap-2 flex-wrap pt-1">
                        {rev.images.map((img, i) => (
                          <div key={i} className="w-16 h-16 rounded-xl overflow-hidden bg-surface-container border border-outline-variant/20">
                            <img src={img} alt="Ảnh đánh giá" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Sticky Booking Card */}
        <div id="booking-calendar-card" className="lg:sticky lg:top-[120px] bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex justify-between items-baseline">
            <span className="font-black text-lg text-on-surface">{room.price.toLocaleString('vi-VN')}đ</span>
            <span className="text-xs text-on-surface-variant">/ đêm</span>
          </div>

          {/* Date Picker Form */}
          <div 
            onClick={() => setShowCardCalendar(!showCardCalendar)}
            className="border border-outline-variant/30 rounded-2xl overflow-hidden bg-surface/30 cursor-pointer hover:border-primary/50 transition-colors"
            title="Nhấp để chọn ngày trên lịch"
          >
            <div className="grid grid-cols-2 divide-x divide-outline-variant/30">
              
              {/* Check-in selector */}
              <div className="p-3 text-left">
                <label className="block text-[9px] text-on-surface-variant font-extrabold uppercase tracking-wider mb-1">Nhận phòng</label>
                <div className="text-xs font-bold text-on-surface truncate flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-primary">calendar_today</span>
                  {checkIn ? checkIn.toLocaleDateString('vi-VN') : 'Chọn ngày'}
                </div>
              </div>

              {/* Check-out selector */}
              <div className="p-3 text-left">
                <label className="block text-[9px] text-on-surface-variant font-extrabold uppercase tracking-wider mb-1">Trả phòng</label>
                <div className="text-xs font-bold text-on-surface truncate flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-primary">calendar_today</span>
                  {checkOut ? checkOut.toLocaleDateString('vi-VN') : 'Chọn ngày'}
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Local Calendar */}
          {showCardCalendar && (
            <div className="border border-outline-variant/30 rounded-2xl p-3 bg-surface-container-lowest animate-fadeIn mt-2 text-xs">
              <div className="flex items-center justify-between mb-3 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant/20 shadow-inner">
                <button onClick={prevMonth} className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors">
                  <span className="material-symbols-outlined text-sm font-bold">chevron_left</span>
                </button>
                <span className="text-xs font-extrabold text-on-surface">
                  {calendarMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                </span>
                <button onClick={nextMonth} className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors">
                  <span className="material-symbols-outlined text-sm font-bold">chevron_right</span>
                </button>
              </div>

              {/* Day names */}
              <div className="grid grid-cols-7 text-center text-[9px] font-extrabold text-on-surface-variant/60 mb-1.5">
                <div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div>
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-y-1 justify-items-center">
                {getCalendarDays().map((day, idx) => {
                  if (!day) return <div key={idx}></div>;
                  
                  const isBlocked = isCalendarDayDisabled(day);
                  const isSel = (checkIn && day.getTime() === checkIn.getTime()) || (checkOut && day.getTime() === checkOut.getTime());
                  
                  let inRange = false;
                  if (checkIn && checkOut && day > checkIn && day < checkOut) {
                    inRange = true;
                  } else if (checkIn && !checkOut && hoveredDate && day > checkIn && day <= hoveredDate) {
                    inRange = true;
                  }

                  const dayTime = day.getTime();

                  // Check if directly under maintenance
                  const isMaint = (room.maintenanceDates || []).some(range => {
                    const rStart = parseYYYYMMDD(range.start);
                    const rEnd = parseYYYYMMDD(range.end);
                    return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
                  });

                  // Check if directly booked
                  const isBooked = activeBookings.some(b => {
                    if (String(b.roomId) !== String(room.id)) return false;
                    if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
                    const bStart = new Date(b.checkIn || b.checkin);
                    const bEnd = new Date(b.checkOut || b.checkout);
                    bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
                    return (dayTime >= bStart.getTime() && dayTime < bEnd.getTime());
                  }) || (room.bookedDates || []).some(range => {
                    const rStart = parseYYYYMMDD(range.start);
                    const rEnd = parseYYYYMMDD(range.end);
                    return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
                  });

                  let dayColorClass = "";
                  if (isSel) {
                    dayColorClass = "bg-primary text-on-primary font-black scale-110 shadow-sm";
                  } else if (inRange) {
                    dayColorClass = "bg-primary-fixed text-primary rounded-none w-full";
                  } else if (isBlocked) {
                    if (isMaint) {
                      dayColorClass = "bg-amber-100/70 text-amber-700 line-through opacity-90 cursor-not-allowed";
                    } else if (isBooked) {
                      dayColorClass = "bg-red-100/70 text-red-600 line-through opacity-90 cursor-not-allowed";
                    } else {
                      dayColorClass = "text-on-surface-variant/30 line-through cursor-not-allowed opacity-40";
                    }
                  } else {
                    dayColorClass = "text-on-surface hover:bg-surface-container-low";
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => handleDayClick(day)}
                      onMouseEnter={() => !checkOut && setHoveredDate(day)}
                      onMouseLeave={() => setHoveredDate(null)}
                      className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center transition-all ${dayColorClass}`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>

              {/* Calendar Legend */}
              <div className="flex items-center justify-around mt-4 pt-3 border-t border-outline-variant/20 text-[9px] font-bold text-on-surface-variant flex-wrap gap-2 select-none">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-100/80 border border-red-200"></span>
                  <span>Đã đặt</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-100/80 border border-amber-200"></span>
                  <span>Bảo trì</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                  <span>Đang chọn</span>
                </div>
              </div>
            </div>
          )}

          {/* Pricing calculations & Booking Trigger */}
          {checkIn && checkOut ? (
            <div className="space-y-3.5 border-t border-outline-variant/20 pt-4 text-xs font-medium text-on-surface-variant">
              <div className="flex justify-between">
                <span>{room.price.toLocaleString('vi-VN')}đ x {getNightsCount()} đêm</span>
                <span className="font-bold text-on-surface">{basePrice.toLocaleString('vi-VN')}đ</span>
              </div>
              <div className="flex justify-between">
                <span>Phí dịch vụ Homer (8%)</span>
                <span className="font-bold text-on-surface">{serviceFee.toLocaleString('vi-VN')}đ</span>
              </div>
              <div className="flex justify-between border-t border-outline-variant/25 pt-3.5 text-sm font-black text-on-surface">
                <span>Tổng chi phí</span>
                <span className="text-primary">{rawTotal.toLocaleString('vi-VN')}đ</span>
              </div>

              {/* Checkout Trigger */}
              <button 
                type="button"
                onClick={() => {
                  if (!isLoggedIn) {
                    localStorage.setItem('homer_redirect_after_login', window.location.pathname);
                    navigate('/login');
                    return;
                  }
                  setCheckoutStep(1);
                  setAppliedCoupon(null);
                  setCouponCode('');
                  setDepositPercent(100);
                  setShowCheckoutModal(true);
                }}
                className="w-full py-3 bg-primary text-on-primary font-bold rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity uppercase text-xs tracking-wider flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm font-bold">shopping_cart_checkout</span>
                Tiến hành đặt phòng
              </button>
            </div>
          ) : (
            <div className="space-y-3 border-t border-outline-variant/20 pt-4">
              <button 
                type="button"
                onClick={() => setShowCardCalendar(true)}
                className="w-full py-3 bg-primary text-on-primary font-bold rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity uppercase text-xs tracking-wider flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm font-bold">calendar_month</span>
                Chọn ngày đặt phòng
              </button>
              <div className="text-center text-[10px] text-on-surface-variant/70 select-none">
                Vui lòng chọn ngày để bắt đầu tính giá và thanh toán.
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Lightbox Gallery Overlay */}
      {showLightbox && (
        <div className="fixed inset-0 bg-black z-[1000] flex flex-col justify-between p-6">
          <div className="flex justify-between items-center text-white">
            <span className="text-xs font-bold">{lightboxIndex + 1} / {images.length}</span>
            <button 
              onClick={() => setShowLightbox(false)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white focus:outline-none"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          
          <div className="flex-grow flex items-center justify-center relative">
            <button 
              onClick={() => setLightboxIndex((lightboxIndex - 1 + images.length) % images.length)}
              className="absolute left-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors focus:outline-none"
            >
              <span className="material-symbols-outlined text-[24px]">chevron_left</span>
            </button>
            <img src={images[lightboxIndex]} alt="Xem ảnh phóng to" className="max-h-[80vh] max-w-[85vw] object-contain rounded-2xl shadow-2xl" />
            <button 
              onClick={() => setLightboxIndex((lightboxIndex + 1) % images.length)}
              className="absolute right-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors focus:outline-none"
            >
              <span className="material-symbols-outlined text-[24px]">chevron_right</span>
            </button>
          </div>
          
          <div className="flex justify-center gap-2 overflow-x-auto py-2">
            {images.map((img, i) => (
              <div 
                key={i} 
                onClick={() => setLightboxIndex(i)}
                className={`w-16 h-12 rounded-lg overflow-hidden cursor-pointer border-2 transition-all flex-shrink-0 ${
                  i === lightboxIndex ? 'border-primary scale-105' : 'border-transparent opacity-50'
                }`}
              >
                <img src={img} alt="Thu nhỏ" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Booking Checkout Wizard Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-black/60 z-[150] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-scaleUp">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-outline-variant/10 flex items-center justify-between shrink-0">
              <h2 className="font-extrabold text-sm text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary font-bold">shopping_cart</span>
                Quy trình đặt phòng - Homer Complex
              </h2>
              <button 
                onClick={() => setShowCheckoutModal(false)}
                className="w-8 h-8 rounded-full border border-outline-variant/50 hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            {/* Stepper Wizard Indicator */}
            {checkoutStep < 4 && (
              <div className="px-6 py-3 bg-surface-container-low border-b border-outline-variant/10 flex justify-between items-center text-[10px] font-extrabold text-on-surface-variant/50 shrink-0">
                <span className={checkoutStep >= 1 ? 'text-primary' : ''}>1. THÔNG TIN KHÁCH HÀNG</span>
                <span className="material-symbols-outlined text-[10px]">chevron_right</span>
                <span className={checkoutStep >= 2 ? 'text-primary' : ''}>2. ƯU ĐÃI & ĐẶT CỌC</span>
                <span className="material-symbols-outlined text-[10px]">chevron_right</span>
                <span className={checkoutStep >= 3 ? 'text-primary' : ''}>3. THANH TOÁN</span>
              </div>
            )}

            {/* Modal Scrollable Body */}
            <div className="flex-grow p-6 overflow-y-auto bg-surface/30">
              
              {/* STEP 1: Personal Info */}
              {checkoutStep === 1 && (
                <div className="space-y-4 text-xs">
                  <div className="flex gap-4 border-b border-outline-variant/10 pb-3">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-on-surface select-none">
                      <input 
                        type="radio" 
                        name="booking_self" 
                        checked={isSelfBooking} 
                        onChange={() => setIsSelfBooking(true)}
                        className="text-primary focus:ring-primary border-outline-variant w-4 h-4"
                      />
                      <span>Tôi là người lưu trú</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-on-surface select-none">
                      <input 
                        type="radio" 
                        name="booking_self" 
                        checked={!isSelfBooking} 
                        onChange={() => setIsSelfBooking(false)}
                        className="text-primary focus:ring-primary border-outline-variant w-4 h-4"
                      />
                      <span>Tôi đặt hộ người khác</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Họ và tên khách lưu trú *</label>
                      <input 
                        type="text" 
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Văn A"
                        required
                        className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Số điện thoại *</label>
                      <input 
                        type="text" 
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Ví dụ: 0912345678"
                        required
                        className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Email liên hệ *</label>
                      <input 
                        type="email" 
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="Ví dụ: email@gmail.com"
                        required
                        className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 text-left">
                      <label className="font-semibold text-on-surface-variant">Quốc tịch *</label>
                      <input 
                        type="text" 
                        value={customerNation}
                        onChange={(e) => setCustomerNation(e.target.value)}
                        required
                        placeholder="Ví dụ: Việt Nam"
                        className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5 text-left">
                      <label className="font-semibold text-on-surface-variant">Giờ nhận phòng quy định</label>
                      <input 
                        type="text" 
                        value="14:00 (Chiều)" 
                        disabled 
                        className="rounded-xl border border-outline-variant/30 bg-surface-container-low/40 text-on-surface-variant/80 py-2 px-3 focus:outline-none font-bold text-center cursor-not-allowed select-none" 
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 text-left">
                      <label className="font-semibold text-on-surface-variant">Giờ trả phòng quy định</label>
                      <input 
                        type="text" 
                        value="12:00 (Trưa)" 
                        disabled 
                        className="rounded-xl border border-outline-variant/30 bg-surface-container-low/40 text-on-surface-variant/80 py-2 px-3 focus:outline-none font-bold text-center cursor-not-allowed select-none" 
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Yêu cầu đặc biệt (Không bắt buộc)</label>
                    <textarea 
                      value={specialRequest} 
                      onChange={(e) => setSpecialRequest(e.target.value)}
                      rows="2"
                      placeholder="Ví dụ: Phòng không hút thuốc, check-in muộn..."
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Discount & Deposit */}
              {checkoutStep === 2 && (
                <div className="space-y-5 text-sm">
                  {/* Step Title */}
                  <h3 className="text-sm font-bold text-on-surface">Bước 2: Ưu đãi & Đặt cọc</h3>

                  {/* Promo Section */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-[#8a3333] tracking-wide uppercase">MÃ GIẢM GIÁ</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="NHẬP MÃ (VÍ DỤ: HOMER10)" 
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="flex-grow rounded-xl border border-outline-variant bg-transparent focus:border-[#a80833] focus:ring-[#a80833] py-2 px-3 uppercase text-xs focus:outline-none text-on-surface"
                      />
                      <button 
                        onClick={applyPromo}
                        className="px-6 py-2 bg-[#4e5567] text-white rounded-xl hover:bg-[#3d4251] transition-colors font-bold text-xs shrink-0"
                      >
                        Áp dụng
                      </button>
                    </div>
                    {couponError && <p className="text-error font-semibold text-[10px] mt-1">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="bg-success-container/30 border border-success/20 text-success p-2 px-3 rounded-lg flex items-center justify-between font-bold text-[10px] mt-1">
                        <span>Đã áp dụng mã {appliedCoupon.code} giảm {appliedCoupon.discount}% (Tối đa {appliedCoupon.maxDiscount.toLocaleString('vi-VN')}đ)</span>
                        <button onClick={() => setAppliedCoupon(null)} className="underline hover:text-error">Gỡ bỏ</button>
                      </div>
                    )}
                  </div>

                  {/* Bill Box (Blue Background) */}
                  <div className="bg-[#eef4ff] rounded-2xl p-5 space-y-3.5 text-xs text-on-surface font-semibold shadow-sm">
                    <div className="flex justify-between items-center">
                      <span>Tổng tiền thuê:</span>
                      <span className="font-bold text-xs text-on-surface">{basePrice.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Giảm giá:</span>
                      <span className="font-bold text-xs text-[#8a3333]">{getDiscountAmount() > 0 ? `-${getDiscountAmount().toLocaleString('vi-VN')}đ` : '0đ'}</span>
                    </div>
                    <div className="border-t border-blue-200/50 my-1"></div>
                    <div className="flex justify-between items-center font-bold text-xs">
                      <span>Tổng thanh toán:</span>
                      <span className="text-[#8a3333]">{grandTotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>

                  {/* Deposit Section */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-bold text-[#8a3333] tracking-wide uppercase">NHẬP SỐ TIỀN ĐẶT CỌC (30% - 100%)</label>
                    <div className="flex items-center gap-3">
                      {/* Percent box */}
                      <div className="relative flex-grow max-w-[100px]">
                        <input 
                          type="number"
                          min="30"
                          max="100"
                          value={depositPercent}
                          onChange={(e) => {
                            const val = Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0));
                            setDepositPercent(val);
                          }}
                          onBlur={() => {
                            if (depositPercent < 30) {
                              showToast('Số tiền cọc tối thiểu là 30%!');
                              setDepositPercent(30);
                            }
                          }}
                          className="w-full rounded-xl border border-outline-variant bg-transparent focus:border-[#a80833] focus:ring-[#a80833] py-2 pl-3 pr-6 focus:outline-none font-bold text-xs text-center"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant text-xs">%</span>
                      </div>

                      {/* separator text */}
                      <span className="text-on-surface font-semibold text-xs text-center shrink-0">hoặc</span>

                      {/* Amount box */}
                      <div className="relative flex-grow">
                        <input 
                          type="text"
                          value={customDepositInput}
                          onChange={handleCustomDepositChange}
                          onBlur={handleCustomDepositBlur}
                          placeholder="Ví dụ: 1.782.000"
                          className="w-full rounded-xl border border-outline-variant bg-transparent focus:border-[#a80833] focus:ring-[#a80833] py-2 px-4 focus:outline-none font-bold text-xs"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-on-surface-variant/80 font-medium">
                      Số tiền cọc tối thiểu (30%): <strong className="text-on-surface font-bold">{(Math.round(grandTotal * 0.3)).toLocaleString('vi-VN')}đ</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 3: Payment Method */}
              {checkoutStep === 3 && (
                <div className="space-y-6 text-xs">
                  {/* Payment selector */}
                  <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-3">
                    <span className="font-bold text-on-surface">Phương thức thanh toán</span>
                    <div className="flex flex-col gap-2">
                      <label className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest cursor-pointer hover:border-primary transition-all">
                        <input 
                          type="radio" 
                          name="pay_method" 
                          value="bank_transfer"
                          checked={paymentMethod === 'bank_transfer'} 
                          onChange={() => setPaymentMethod('bank_transfer')}
                          className="text-primary focus:ring-primary w-4 h-4"
                        />
                        <span className="material-symbols-outlined text-primary text-lg">account_balance</span>
                        <div className="text-left">
                          <div className="font-bold text-on-surface">Chuyển khoản ngân hàng</div>
                          <div className="text-[10px] text-on-surface-variant/70 mt-0.5">Xử lý tự động nhanh chóng bằng mã QR giao dịch</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest cursor-pointer hover:border-primary transition-all">
                        <input 
                          type="radio" 
                          name="pay_method" 
                          value="visa_master"
                          checked={paymentMethod === 'visa_master'} 
                          onChange={() => setPaymentMethod('visa_master')}
                          className="text-primary focus:ring-primary w-4 h-4"
                        />
                        <span className="material-symbols-outlined text-primary text-lg">credit_card</span>
                        <div className="text-left">
                          <div className="font-bold text-on-surface">Thẻ tín dụng (Visa / Mastercard)</div>
                          <div className="text-[10px] text-on-surface-variant/70 mt-0.5">Cổng thanh toán bảo mật chuẩn SSL toàn cầu</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest cursor-pointer hover:border-primary transition-all">
                        <input 
                          type="radio" 
                          name="pay_method" 
                          value="e_wallet"
                          checked={paymentMethod === 'e_wallet'} 
                          onChange={() => setPaymentMethod('e_wallet')}
                          className="text-primary focus:ring-primary w-4 h-4"
                        />
                        <span className="material-symbols-outlined text-primary text-lg">wallet</span>
                        <div className="text-left">
                          <div className="font-bold text-on-surface">Ví điện tử MoMo / ZaloPay</div>
                          <div className="text-[10px] text-on-surface-variant/70 mt-0.5">Tiện lợi, xác nhận giao dịch tức thời trên app di động</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Summary bill */}
                  <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-3 font-semibold text-on-surface-variant">
                    <span className="font-bold text-on-surface">Tóm tắt giao dịch đặt phòng</span>
                    <div className="flex justify-between">
                      <span>Căn hộ</span>
                      <span className="font-bold text-on-surface">{room.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Thời gian đặt</span>
                      <span className="font-bold text-on-surface">{checkIn?.toLocaleDateString('vi-VN')} - {checkOut?.toLocaleDateString('vi-VN')} ({getNightsCount()} đêm)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tạm tính</span>
                      <span className="font-bold text-on-surface">{rawTotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-success">
                        <span>Mã giảm giá ({appliedCoupon.code})</span>
                        <span className="font-bold">-{getDiscountAmount().toLocaleString('vi-VN')}đ</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold border-t border-outline-variant/10 pt-2 text-on-surface">
                      <span>Tổng hóa đơn đặt</span>
                      <span>{grandTotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-primary">
                      <span>Cọc thanh toán trước ({depositPercent}%)</span>
                      <span>{depositAmount.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Success confirmation screen */}
              {checkoutStep === 4 && successBookingData && (
                <div className="space-y-6 text-xs text-center py-6 animate-scaleUp">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                    <span className="material-symbols-outlined text-[36px] font-bold">check</span>
                  </div>
                  <div>
                    <h3 className="font-black text-base text-on-surface">ĐẶT PHÒNG THÀNH CÔNG!</h3>
                    <p className="text-on-surface-variant/70 mt-1">Hệ thống ghi nhận đơn hàng ở trạng thái <strong>Chờ xác nhận</strong>.</p>
                  </div>

                  <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 text-left space-y-2.5 font-medium text-on-surface-variant max-w-md mx-auto">
                    <div className="flex justify-between">
                      <span>Mã đặt phòng</span>
                      <span className="font-bold text-primary">{generatedBookingCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Họ và tên khách</span>
                      <span className="font-bold text-on-surface">{customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Căn hộ</span>
                      <span className="font-bold text-on-surface">{room.name}</span>
                    </div>
                    <div className="flex justify-between border-t border-outline-variant/10 pt-2">
                      <span>Số tiền cọc cần trả</span>
                      <span className="font-bold text-primary text-sm">{depositAmount.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>

                  {paymentMethod === 'bank_transfer' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-left space-y-3 max-w-md mx-auto">
                      <span className="font-bold text-blue-900 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                        <span className="material-symbols-outlined text-sm">account_balance</span>
                        Thông tin tài khoản ngân hàng
                      </span>
                      <div className="space-y-1.5 text-blue-950 font-medium">
                        <div className="flex justify-between"><span>Ngân hàng</span><span className="font-bold">Vietcombank (VCB)</span></div>
                        <div className="flex justify-between"><span>Số tài khoản</span><span className="font-bold">0123456789</span></div>
                        <div className="flex justify-between"><span>Tên tài khoản</span><span className="font-bold">CONG TY TNHH HOMER COMPLEX</span></div>
                        <div className="flex justify-between"><span>Số tiền chuyển</span><span className="font-bold text-primary">{depositAmount.toLocaleString('vi-VN')}đ</span></div>
                        <div className="flex justify-between"><span>Nội dung chuyển khoản</span><span className="font-black text-primary bg-primary/10 px-2 py-0.5 rounded">{generatedBookingCode}</span></div>
                      </div>
                      <p className="text-[10px] text-blue-800/80 leading-relaxed border-t border-blue-200/50 pt-2">Vui lòng quét QR chuyển khoản hoặc nhập chính xác nội dung <strong>{generatedBookingCode}</strong> để hệ thống tự động xác nhận đơn cọc nhanh nhất.</p>
                    </div>
                  )}

                  {paymentMethod !== 'bank_transfer' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-left max-w-md mx-auto text-emerald-950 font-medium leading-relaxed">
                      Cổng thanh toán liên kết đang xử lý giao dịch. Vui lòng thanh toán qua ứng dụng đã mở để hoàn tất đặt cọc phòng. Sau khi hệ thống xác nhận thanh toán thành công, bạn sẽ nhận được thông báo duyệt.
                    </div>
                  )}

                </div>
              )}

            </div>

            {/* Modal Footer (Actions) */}
            <div className="px-6 py-4 border-t border-outline-variant/10 flex justify-between items-center bg-surface-container-low shrink-0">
              {checkoutStep === 4 ? (
                <button 
                  onClick={() => {
                    setShowCheckoutModal(false);
                    navigate('/bookings');
                  }}
                  className="w-full py-2.5 bg-primary text-on-primary font-bold rounded-xl text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm font-bold">receipt_long</span>
                  Xem danh sách đơn đặt phòng
                </button>
              ) : (
                <>
                  <button 
                    disabled={checkoutStep === 1}
                    onClick={() => setCheckoutStep(prev => prev - 1)}
                    className="px-6 py-2.5 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Quay lại
                  </button>
                  
                  {checkoutStep < 3 ? (
                    <button 
                      onClick={() => {
                        if (checkoutStep === 1) {
                          // Validate Step 1
                          if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
                            alert('Vui lòng điền đầy đủ các trường thông tin bắt buộc (*)!');
                            return;
                          }
                        }
                        setCheckoutStep(prev => prev + 1);
                      }}
                      className="px-6 py-2.5 bg-[#a80833] text-white font-bold rounded-xl text-xs hover:opacity-90 transition-opacity shadow-md shadow-red-900/10"
                    >
                      Tiếp tục
                    </button>
                  ) : (
                    <button 
                      onClick={handleBookingSubmit}
                      className="px-5 py-2.5 bg-primary text-on-primary font-bold rounded-xl text-xs hover:opacity-90 transition-opacity shadow-sm shadow-primary/20 flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-sm font-bold">check_circle</span>
                      Hoàn thành & Đặt phòng
                    </button>
                  )}
                </>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Sticky Bottom Bar for Mobile & Tablet Booking */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest border-t border-outline-variant/30 px-5 py-3.5 shadow-2xl flex items-center justify-between gap-4">
        <div className="flex flex-col text-left">
          <div className="flex items-baseline gap-1">
            <span className="font-black text-sm text-on-surface">{(room.price || 0).toLocaleString('vi-VN')}đ</span>
            <span className="text-[10px] text-on-surface-variant">/ đêm</span>
          </div>
          <span className="text-[10px] text-primary font-bold">
            {checkIn && checkOut 
              ? `${checkIn.toLocaleDateString('vi-VN').substring(0,5)} - ${checkOut.toLocaleDateString('vi-VN').substring(0,5)}` 
              : 'Chưa chọn ngày'}
          </span>
        </div>
        
        {checkIn && checkOut ? (
          <button 
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                localStorage.setItem('homer_redirect_after_login', window.location.pathname);
                navigate('/login');
                return;
              }
              setCheckoutStep(1);
              setAppliedCoupon(null);
              setCouponCode('');
              setDepositPercent(100);
              setShowCheckoutModal(true);
            }}
            className="px-5 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl shadow-md hover:opacity-90 transition-opacity uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0"
          >
            <span className="material-symbols-outlined text-sm font-bold">shopping_cart_checkout</span>
            Đặt ngay
          </button>
        ) : (
          <button 
            type="button"
            onClick={() => {
              const calElement = document.getElementById('booking-calendar-card');
              if (calElement) {
                calElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }}
            className="px-5 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl shadow-md hover:opacity-90 transition-opacity uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0"
          >
            <span className="material-symbols-outlined text-sm font-bold">calendar_month</span>
            Chọn ngày
          </button>
        )}
      </div>

    </div>
  );
}
