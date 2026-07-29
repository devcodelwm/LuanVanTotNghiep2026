import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useCart } from '../../contexts/useCart';
import { useNotification } from '../../contexts/useNotification';
import {
  availabilityService,
  bookingService,
  favoritesService,
  homestayCanService,
  homestayTypeService,
  maintenanceService,
  pricingService,
  reviewService,
  userService
} from '../../services';
import { isUnavailableBookingStatus } from '../../services/availability.js';
import { setRedirectAfterLogin } from '../../services/apiStore';
import { getStoredSearchState } from '../../hooks';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import CalendarMonth from '../../components/calendar/CalendarMonth';
import { AmenityList, HomestayInfo, ImageGallery, ReviewList } from '../../components/homestay';
import { parseVietnamDate } from '../../utils/date';

const pad2 = (value) => String(value).padStart(2, '0');

const formatDate = (date, fallback = 'Thêm ngày') => {
  if (!date) return fallback;
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const toIsoDateString = (date) => {
  if (!date) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const HomestayDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const { isLoggedIn, userEmail } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useNotification();
  const [favorites, setFavorites] = useState({});

  // Load favorites
  useEffect(() => {
    if (!isLoggedIn || !userEmail) {
      setFavorites({});
      return;
    }

    setFavorites(favoritesService.getFavorites(userEmail));
    favoritesService.loadFavoritesFromApi(userEmail)
      .then(setFavorites)
      .catch(() => {});
  }, [isLoggedIn, userEmail]);

  // --- Normal Room Detail Load ---
  const room = useMemo(() => {
    const loaiList = homestayTypeService.getLoaiHomestays();
    const cans = homestayCanService.getPhysicalRooms();
    
    const activeListingsData = cans.map(can => {
      const loai = loaiList.find(l => String(l.id) === String(can.loai_homestay_id));
      return homestayTypeService.buildListingFromCan(can, loai);
    }).filter(Boolean);

    const roomId = parseInt(id);
    return activeListingsData.find(r => r.canId === roomId || r.id === roomId);
  }, [id]);

  // --- Date Picker States ---
  const [calCheckIn, setCalCheckIn] = useState(null);
  const [calCheckOut, setCalCheckOut] = useState(null);
  const [calBaseDate, setCalBaseDate] = useState(new Date());
  const [hoveredDate, setHoveredDate] = useState(null);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(true);
  const [roomAvailability, setRoomAvailability] = useState(null);
  const [availableAlternatives, setAvailableAlternatives] = useState([]);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isCreatingHold, setIsCreatingHold] = useState(false);
  const [availabilityNow, setAvailabilityNow] = useState(Date.now());
  const [calendarAvailability, setCalendarAvailability] = useState({ booked: [], maintenance: [], held: [] });
  const [isCalendarAvailabilityLoading, setIsCalendarAvailabilityLoading] = useState(false);


  // --- Guests & Quantity States ---
  const [guestCount, setGuestCount] = useState(1);
  const [bookingQuantity] = useState(1);

  // --- Gallery Lightbox State ---

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0,0,0,0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d;
  }, []);

  useEffect(() => {
    if (!room) {
      setCalendarAvailability({ booked: [], maintenance: [], held: [] });
      return undefined;
    }

    let active = true;
    const to = new Date(maxDate);
    to.setDate(to.getDate() + 1);
    setIsCalendarAvailabilityLoading(true);

    availabilityService.getRoomAvailabilityCalendar({
      unitId: room.canId || room.id,
      from: toIsoDateString(today),
      to: toIsoDateString(to)
    })
      .then((data) => {
        if (active) {
          setCalendarAvailability({
            booked: Array.isArray(data?.booked) ? data.booked : [],
            maintenance: Array.isArray(data?.maintenance) ? data.maintenance : [],
            held: Array.isArray(data?.held) ? data.held : []
          });
        }
      })
      .catch((error) => console.warn('Could not load room availability calendar:', error))
      .finally(() => {
        if (active) setIsCalendarAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [maxDate, room, today]);

  useEffect(() => {
    const state = getStoredSearchState();
    if (state) {
      if (state.checkIn) {
        const ci = new Date(state.checkIn);
        ci.setHours(0,0,0,0);
        setCalCheckIn(ci);
        setCalBaseDate(new Date(ci.getFullYear(), ci.getMonth(), 1));
      }
      if (state.checkOut) {
        const co = new Date(state.checkOut);
        co.setHours(0,0,0,0);
        setCalCheckOut(co);
        setIsCalendarExpanded(false);
      }
      if (room) {
        const totalG = (state.adults || 0) + (state.children || 0);
        setGuestCount(Math.max(1, Math.min(totalG || 1, room.maxGuests)));
      }
    }
  }, [room]);

  useEffect(() => {
    if (!room || !calCheckIn || !calCheckOut) {
      setRoomAvailability(null);
      setAvailableAlternatives([]);
      setIsCheckingAvailability(false);
      return undefined;
    }

    let active = true;
    const unitId = room.canId || room.id;
    const alternativeUnits = homestayCanService.getPhysicalRooms().filter((unit) => (
      String(unit.loai_homestay_id) === String(room.loai_id) &&
      String(unit.id) !== String(unitId) &&
      unit.trang_thai === 'hoat_dong'
    ));
    const unitIds = [unitId, ...alternativeUnits.map((unit) => unit.id)];
    const checkIn = toIsoDateString(calCheckIn);
    const checkOut = toIsoDateString(calCheckOut);
    setIsCheckingAvailability(true);

    const refreshAvailability = async () => {
      try {
        const statuses = await availabilityService.checkRoomAvailability({ unitIds, checkIn, checkOut });
        if (active) {
          setRoomAvailability(statuses[String(unitId)] || statuses[unitId] || { status: 'available' });
          setAvailableAlternatives(alternativeUnits.filter((unit) => (
            (statuses[String(unit.id)] || statuses[unit.id])?.status === 'available'
          )).slice(0, 3));
        }
      } catch (error) {
        console.warn('Could not check room availability:', error);
        if (active) setRoomAvailability({ status: 'unknown' });
      } finally {
        if (active) setIsCheckingAvailability(false);
      }
    };

    refreshAvailability();
    const timerId = window.setInterval(refreshAvailability, 5000);

    return () => {
      active = false;
      window.clearInterval(timerId);
    };
  }, [room, calCheckIn, calCheckOut]);

  useEffect(() => {
    if (roomAvailability?.status !== 'held') return undefined;
    const timerId = window.setInterval(() => setAvailabilityNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [roomAvailability?.status]);



  // --- Booked & Maintenance Date Sets ---
  const { bookedSet, maintenanceSet, maintenanceEdgeSet, heldSet } = useMemo(() => {
    const bSet = new Set();
    const mSet = new Set();
    const mEdgeSet = new Set();
    const hSet = new Set();
    if (!room) return { bookedSet: bSet, maintenanceSet: mSet, maintenanceEdgeSet: mEdgeSet, heldSet: hSet };

    const targetCanId = room.canId || room.id;

    // 1. Static room.bookedDates
    if (room.bookedDates) {
      room.bookedDates.forEach(range => {
        let d = new Date(range.start);
        const end = new Date(range.end);
        d.setHours(0,0,0,0);
        end.setHours(0,0,0,0);
        while (d < end) {
          bSet.add(d.toDateString());
          d.setDate(d.getDate() + 1);
        }
      });
    }

    calendarAvailability.booked.forEach(range => {
      let d = new Date(`${range.start}T00:00:00`);
      const end = new Date(`${range.end}T00:00:00`);
      while (d < end) {
        bSet.add(d.toDateString());
        d.setDate(d.getDate() + 1);
      }
    });

    calendarAvailability.held.forEach(range => {
      let d = new Date(`${range.start}T00:00:00`);
      const end = new Date(`${range.end}T00:00:00`);
      while (d < end) {
        hSet.add(d.toDateString());
        d.setDate(d.getDate() + 1);
      }
    });

    const maints = maintenanceService.getMaintenances().filter(m => 
      String(m.can_homestay_id) === String(targetCanId) &&
      (!m.trang_thai || m.trang_thai === 'dang_len_lich' || m.trang_thai === 'dang_bao_tri')
    );
    maints.forEach(m => {
      let d = parseVietnamDate(m.ngay_bat_dau);
      const end = parseVietnamDate(m.ngay_ket_thuc);
      d.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      mEdgeSet.add(d.toDateString());
      mEdgeSet.add(end.toDateString());
      while (d <= end) {
        mSet.add(d.toDateString());
        d.setDate(d.getDate() + 1);
      }
    });

    calendarAvailability.maintenance.forEach(range => {
      let d = new Date(`${range.start}T00:00:00`);
      const end = new Date(`${range.end}T00:00:00`);
      while (d < end) {
        mSet.add(d.toDateString());
        d.setDate(d.getDate() + 1);
      }
    });

    // 3. Dynamic Bookings
    const activeBookings = bookingService.getBookings().filter(b => {
      if (isUnavailableBookingStatus(b.status)) {
        return false;
      }
      return (b.chi_tiet_don_dat || []).some(ct => String(ct.can_homestay_id) === String(targetCanId));
    });
    activeBookings.forEach(b => {
      let d = new Date(b.checkIn || b.checkin);
      const end = new Date(b.checkOut || b.checkout);
      d.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      while (d < end) {
        bSet.add(d.toDateString());
        d.setDate(d.getDate() + 1);
      }
    });

    return { bookedSet: bSet, maintenanceSet: mSet, maintenanceEdgeSet: mEdgeSet, heldSet: hSet };
  }, [calendarAvailability, room]);

  // --- Date Picker Logic ---
  const handleDateClick = (date) => {
    const timeVal = date.getTime();

    // Click to deselect
    if (calCheckIn && timeVal === calCheckIn.getTime()) {
      setCalCheckIn(null);
      setCalCheckOut(null);
      return;
    }
    if (calCheckOut && timeVal === calCheckOut.getTime()) {
      setCalCheckIn(null);
      setCalCheckOut(null);
      return;
    }

    // Both selected -> start a new selection
    if (calCheckIn && calCheckOut) {
      setCalCheckIn(date);
      setCalCheckOut(null);
      return;
    }

    // Only check-in is selected
    if (calCheckIn && !calCheckOut) {
      if (timeVal < calCheckIn.getTime()) {
        setCalCheckIn(date);
      } else {
        // Check if blocked in between
        let blocked = false;
        let temp = new Date(calCheckIn);
        while (temp < date) {
          if (bookedSet.has(temp.toDateString()) || maintenanceSet.has(temp.toDateString()) || heldSet.has(temp.toDateString())) {
            blocked = true;
            break;
          }
          temp.setDate(temp.getDate() + 1);
        }
        if (blocked) {
          alert('Không thể đặt căn vượt qua các ngày đã có khách đặt hoặc đang bảo trì!');
          return;
        }

        const diffNights = Math.round((date.getTime() - calCheckIn.getTime()) / 86400000);
        if (diffNights < 1) {
          alert('Ngày trả phòng phải sau ngày nhận ít nhất 1 đêm!');
          return;
        }
        setCalCheckOut(date);
        setIsCalendarExpanded(false);
      }
      return;
    }

    // Nothing selected
    setCalCheckIn(date);
    setCalCheckOut(null);
  };

  const handleClearSelectedDates = () => {
    setCalCheckIn(null);
    setCalCheckOut(null);
    setIsCalendarExpanded(true);
  };

  // --- Pricing calculations ---
  const currentNights = useMemo(() => {
    if (!calCheckIn || !calCheckOut) return 0;
    return Math.round((calCheckOut.getTime() - calCheckIn.getTime()) / 86400000);
  }, [calCheckIn, calCheckOut]);

  const priceDetails = useMemo(() => {
    if (!room || !calCheckIn || !calCheckOut) return null;
    return pricingService.calculateBookingPrice(room.loai_id, toIsoDateString(calCheckIn), toIsoDateString(calCheckOut), bookingQuantity);
  }, [room, calCheckIn, calCheckOut, bookingQuantity]);

  const priceSummary = useMemo(() => {
    if (!priceDetails) return null;

    const vatRate = 0.08;
    const vatAmount = Math.round(priceDetails.grandTotal * vatRate);
    const totalWithVat = priceDetails.grandTotal + vatAmount;

    return {
      ...priceDetails,
      vatRate,
      vatAmount,
      totalWithVat
    };
  }, [priceDetails]);

  const displayNightlyPrice = useMemo(() => {
    if (!room) return 0;
    return pricingService.getMonthlyAdjustedBasePrice(room.price, calCheckIn || new Date());
  }, [room, calCheckIn]);

  // --- Dynamic Review & Ratings calculation ---
  const { reviewsList, averageRating } = useMemo(() => {
    if (!room) return { reviewsList: [], averageRating: null };

    const dynamicReviews = [];
    const hiddenReviewCodes = new Set();
    const matchesCurrentRoom = (source = {}) => {
      const sourceLoaiIds = [
        source.loaiId,
        source.loai_id,
        source.loai_homestay_id,
        ...(Array.isArray(source.loaiIds) ? source.loaiIds : [])
      ].filter(Boolean).map(String);
      const sourceCanIds = [
        source.canId,
        source.roomId,
        source.can_homestay_id,
        ...(Array.isArray(source.canIds) ? source.canIds : []),
        ...(Array.isArray(source.roomIds) ? source.roomIds : [])
      ].filter(Boolean).map(String);
      const details = Array.isArray(source.chi_tiet_don_dat) ? source.chi_tiet_don_dat : [];

      details.forEach(ct => {
        if (ct?.can_homestay_id) sourceCanIds.push(String(ct.can_homestay_id));
        if (ct?.loai_homestay_id) sourceLoaiIds.push(String(ct.loai_homestay_id));
      });

      return sourceCanIds.includes(String(room.canId)) || sourceLoaiIds.includes(String(room.loai_id));
    };
    reviewService.getReviews().forEach(r => {
      if (r?.bookingCode && r.reviewViolated) {
        hiddenReviewCodes.add(r.bookingCode);
      }
      if (r && !r.reviewViolated && matchesCurrentRoom(r)) {
        dynamicReviews.push(r);
      }
    });

    // Pull reviews linked to local user bookings too
    const allBookings = bookingService.getBookings();
    allBookings.forEach(b => {
      if (b && b.review && !b.reviewViolated && b.code && !hiddenReviewCodes.has(b.code)) {
        if (matchesCurrentRoom(b) && !dynamicReviews.some(r => r.bookingCode === b.code)) {
          const stars = Number(b.review.rating || b.review.stars || 0);
          dynamicReviews.push({
            id: 'rev-' + b.code,
            bookingCode: b.code,
            name: b.customerName || 'Khách hàng',
            stars: Number.isFinite(stars) ? stars : 0,
            comment: b.review.comment || '',
            image: b.review.image || null,
            images: b.review.images || (b.review.image ? [b.review.image] : []),
            date: b.review.date || b.createdAt || new Date().toISOString(),
            avatar: String(b.customerName || 'K').trim().charAt(0).toUpperCase(),
            avatarUrl: userService.getAvatar(b.userEmail || b.customerEmail || '') || null
          });
        }
      }
    });

    const ratedReviews = dynamicReviews.filter(review => Number(review.stars) > 0);
    let avg = Number(room.rating && room.rating !== 'undefined' ? room.rating : 0);
    if (ratedReviews.length > 0) {
      const totalStars = ratedReviews.reduce((sum, r) => sum + Number(r.stars || 0), 0);
      avg = Math.round((totalStars / ratedReviews.length) * 100) / 100;
    }

    return { reviewsList: dynamicReviews, averageRating: avg > 0 ? avg : null };
  }, [room]);

  // Gallery Lists
  const galleryImages = useMemo(() => {
    if (!room) return [];
    if (Array.isArray(room.images) && room.images.length > 0) {
      return room.images;
    }
    const imgs = [
      ...(Array.isArray(room.extraImages) ? room.extraImages : []),
      room.image
    ].filter(Boolean);
    return [...new Set(imgs)];
  }, [room]);

  // --- Toggle Favorite ---
  const handleToggleFavorite = () => {
    if (!isLoggedIn || !userEmail) {
      showToast('Vui lòng đăng nhập trước khi thêm vào danh sách yêu thích!', 'error');
      setRedirectAfterLogin(`${window.location.pathname}${window.location.search}`);
      navigate('/login?tab=login');
      return;
    }

    const itemId = room?.canId || room?.id;
    if (!itemId) return;

    const nextFavorites = favoritesService.toggleFavorite(userEmail, itemId);
    setFavorites(nextFavorites);
    showToast(nextFavorites[itemId] ? 'Đã thêm vào danh sách yêu thích' : 'Đã xóa khỏi danh sách yêu thích');
  };

  // --- Add To Cart ---
  const refreshSelectedRoomAvailability = async () => {
    const unitId = room.canId || room.id;
    const statuses = await availabilityService.checkRoomAvailability({
      unitIds: [unitId],
      checkIn: toIsoDateString(calCheckIn),
      checkOut: toIsoDateString(calCheckOut)
    });
    const status = statuses[String(unitId)] || statuses[unitId] || { status: 'available' };
    setRoomAvailability(status);
    return status;
  };

  const handleAddToCartDetail = async () => {
    // Search checkIn/checkOut fallback
    const ciForCart = calCheckIn ? toIsoDateString(calCheckIn) : '';
    const coForCart = calCheckOut ? toIsoDateString(calCheckOut) : '';

    if (!ciForCart || !coForCart) {
      alert('Vui lòng chọn ngày nhận phòng và trả phòng trên lịch trước khi thêm vào lịch!');
      return;
    }

    let latestStatus;
    try {
      latestStatus = await refreshSelectedRoomAvailability();
    } catch (error) {
      console.warn('Could not refresh availability before adding to cart:', error);
      showToast('Không thể kiểm tra tình trạng căn. Vui lòng thử lại.', 'error');
      return;
    }

    if (latestStatus.status !== 'available') {
      showToast('Căn này không còn trống trong khoảng ngày đã chọn.', 'error');
      return;
    }

    try {
      addToCart({
        canId: room.canId || room.id,
        loai_id: room.loai_id,
        ten_can: room.ten_can,
        name: room.name,
        price: room.price,
        checkIn: ciForCart,
        checkOut: coForCart,
        image: galleryImages[0] || room.image
      });
      showToast(`Đã thêm căn ${room.ten_can} vào lịch`);
    } catch (err) {
      alert(err.message || 'Không thể thêm vào lịch.');
    }
  };

  // --- Book Now / Open Booking Modal ---
  const handleOpenBookingModal = async () => {
    if (!calCheckIn || !calCheckOut) {
      alert('Vui lòng chọn ngày nhận phòng và trả phòng hợp lệ trên lịch trước khi tiến hành đặt căn!');
      return;
    }

    setIsCreatingHold(true);
    try {
      const hold = await availabilityService.createRoomHold({
        unitIds: [room.canId || room.id],
        checkIn: toIsoDateString(calCheckIn),
        checkOut: toIsoDateString(calCheckOut)
      });

      navigate('/checkout', {
        state: {
          isCartCheckoutMode: false,
          room: room,
          checkIn: calCheckIn.toISOString(),
          checkOut: calCheckOut.toISOString(),
          guestCount: guestCount,
          bookingQuantity: bookingQuantity,
          holdToken: hold.holdToken,
          holdExpiresAt: hold.expiresAt
        }
      });
    } catch (error) {
      console.warn('Could not hold room:', error);
      await refreshSelectedRoomAvailability().catch(() => {});
      showToast('Căn này vừa được khách khác giữ hoặc đặt. Vui lòng chọn căn khác.', 'error');
    } finally {
      setIsCreatingHold(false);
    }
  };

  // Renders standard Mon-Sun grid for details page
  const renderCalendarMonth = () => {
    const getDetailDayState = (date) => {
      const timeVal = date.getTime();
      const isPast = timeVal < today.getTime();
      const isAfterMax = timeVal > maxDate.getTime();
      const isOccupiedNight = bookedSet.has(date.toDateString()) || maintenanceSet.has(date.toDateString()) || heldSet.has(date.toDateString());

      let isSelectable = true;
      if (isPast || isAfterMax || isCalendarAvailabilityLoading) {
        isSelectable = false;
      } else if (calCheckIn && !calCheckOut) {
        if (timeVal <= calCheckIn.getTime()) {
          isSelectable = timeVal === calCheckIn.getTime();
        } else {
          let blocked = false;
          const temp = new Date(calCheckIn);
          while (temp.getTime() < timeVal) {
            if (bookedSet.has(temp.toDateString()) || maintenanceSet.has(temp.toDateString()) || heldSet.has(temp.toDateString())) {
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

      let cls = 'cal-day-btn ';
      const isCheckIn = calCheckIn && timeVal === calCheckIn.getTime();
      const isCheckOut = calCheckOut && timeVal === calCheckOut.getTime();
      const inRange = calCheckIn && calCheckOut && timeVal > calCheckIn.getTime() && timeVal < calCheckOut.getTime();
      const hovered = calCheckIn && !calCheckOut && hoveredDate && timeVal > calCheckIn.getTime() && timeVal <= hoveredDate.getTime();

      if (!isSelectable) {
        if (isPast || isAfterMax || isCalendarAvailabilityLoading) {
          cls += 'disabled text-on-surface-variant/30 opacity-40 cursor-not-allowed pointer-events-none';
        } else if (bookedSet.has(date.toDateString())) {
          cls += 'disabled booked-date cursor-not-allowed pointer-events-none';
        } else if (maintenanceSet.has(date.toDateString())) {
          cls += `disabled ${maintenanceEdgeSet.has(date.toDateString()) ? 'maintenance-edge-date' : 'maintenance-date'} cursor-not-allowed pointer-events-none`;
        } else if (heldSet.has(date.toDateString())) {
          cls += 'disabled held-date cursor-not-allowed pointer-events-none';
        } else {
          cls += 'disabled text-on-surface-variant/20 opacity-30 cursor-not-allowed pointer-events-none';
        }
      } else if (isCheckIn || isCheckOut) {
        cls += 'selected';
      } else if (inRange || hovered) {
        cls += 'in-range';
      }

      return {
        className: cls,
        disabled: !isSelectable,
        selectable: isSelectable,
        title: bookedSet.has(date.toDateString())
          ? 'Đã có khách đặt'
          : maintenanceSet.has(date.toDateString())
            ? 'Đang bảo trì'
            : heldSet.has(date.toDateString())
              ? 'Đang được khách khác giữ'
              : undefined
      };
    };

    return (
      <div>
        <CalendarMonth
          baseDate={calBaseDate}
          showNavigation
          onPreviousMonth={() => setCalBaseDate(new Date(calBaseDate.getFullYear(), calBaseDate.getMonth() - 1, 1))}
          onNextMonth={() => setCalBaseDate(new Date(calBaseDate.getFullYear(), calBaseDate.getMonth() + 1, 1))}
          getDayState={getDetailDayState}
          onDayClick={handleDateClick}
          onDayMouseEnter={(date) => {
            if (calCheckIn && !calCheckOut) setHoveredDate(date);
          }}
          onDayMouseLeave={() => setHoveredDate(null)}
        />
        {(calCheckIn || calCheckOut) && (
          <button onClick={handleClearSelectedDates} className="mt-3 text-xs font-semibold text-primary hover:underline w-full text-center">
            Xóa ngày đã chọn
          </button>
        )}
      </div>
    );
  };
  // Amenities static mappings
  const amenityInfo = {
    wifi:    { icon: 'wifi',               label: 'WiFi tốc độ cao' },
    ac:      { icon: 'ac_unit',            label: 'Điều hòa nhiệt độ' },
    kitchen: { icon: 'soup_kitchen',       label: 'Nhà bếp đầy đủ' },
    pool:    { icon: 'pool',               label: 'Hồ bơi' },
    gym:     { icon: 'fitness_center',     label: 'Phòng gym' },
    parking: { icon: 'local_parking',      label: 'Chỗ đậu xe' }
  };

  const availabilityStatus = roomAvailability?.status;
  const heldSecondsLeft = roomAvailability?.heldUntil
    ? Math.max(0, Math.ceil((new Date(roomAvailability.heldUntil).getTime() - availabilityNow) / 1000))
    : 0;
  const heldUntilLabel = roomAvailability?.heldUntil
    ? new Date(roomAvailability.heldUntil).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : '';
  const availabilityBlocked = Boolean(calCheckIn && calCheckOut) && (
    isCheckingAvailability || !roomAvailability || availabilityStatus !== 'available'
  );

  if (!room) {
    return (
      <div className="flex flex-col min-h-screen bg-surface">
        <Header />
        <main className="flex-grow flex items-center justify-center py-24">
          <div className="text-center">
            <span className="material-symbols-outlined text-[64px] text-outline-variant">search_off</span>
            <h2 className="text-xl font-bold mt-4 mb-2">Không tìm thấy homestay</h2>
            <p className="text-on-surface-variant mb-6">Homestay bạn đang tìm kiếm không tồn tại.</p>
            <Link to="/" className="bg-primary text-on-primary px-6 py-3 rounded-xl font-bold hover:opacity-90 transition-opacity">Quay lại trang chủ</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Header />

      <main className="flex-grow max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop pt-[100px] pb-12 flex flex-col gap-6">
          <div className="animate-fadeUp text-left">
            
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-on-surface-variant mb-6">
              <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
              <span className="material-symbols-outlined text-base">chevron_right</span>
              <span className="text-on-surface font-semibold truncate">{room?.ten_can}</span>
            </nav>

          {/* Title row */}
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-on-surface">{room.ten_can}</h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-on-surface-variant">
                {averageRating ? (
                  <span className="flex items-center gap-1 font-semibold text-on-surface">
                    <span className="material-symbols-outlined text-base text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    {averageRating}
                  </span>
                ) : null}
                {room.area ? <span>{room.area} m²</span> : null}
                {room.maxGuests ? <span>Tối đa {room.maxGuests} khách</span> : null}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleToggleFavorite}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant hover:bg-surface-container-low transition-colors text-sm font-bold text-on-surface cursor-pointer shadow-sm bg-surface"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{
                    fontVariationSettings: `'FILL' ${favorites[String(room?.canId || room?.id)] ? 1 : 0}`,
                    color: favorites[String(room?.canId || room?.id)] ? '#b90538' : 'currentColor'
                  }}
                >
                  favorite
                </span>
                {favorites[String(room?.canId || room?.id)] ? 'Đã yêu thích' : 'Yêu thích'}
              </button>
            </div>
          </div>

          <ImageGallery
            images={galleryImages}
            fallbackImage={room.image}
            title={room.name || room.ten_can}
          />
          {/* Details & Booking Cards column */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12 items-start">
            
            {/* Left Content column */}
            <div className="flex flex-col gap-8">
              {/* Description */}
              <section>
                <h2 className="text-lg font-bold text-on-surface mb-3">Mô tả homestay</h2>
                <p className="text-on-surface-variant leading-relaxed font-medium text-sm">{room.description}</p>
              </section>

              <hr className="border-outline-variant/40" />

              {/* Room specs */}
              <section>
                <h2 className="text-lg font-bold text-on-surface mb-4">Thông tin cơ bản</h2>
                <HomestayInfo homestay={room} />
              </section>

              <hr className="border-outline-variant/40" />

              {/* Amenities */}
              <section>
                <h2 className="text-lg font-bold text-on-surface mb-4 font-bold">Tiện ích homestay</h2>
                <AmenityList
                  amenities={room.amenities || []}
                  getAmenity={(amenity) => amenityInfo[amenity] || { icon: 'check_circle', label: amenity }}
                />
              </section>

              <hr className="border-outline-variant/40" />

              {/* Calendar details */}
              <section className="lg:hidden">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-on-surface">Chọn ngày lưu trú</h2>
                </div>
                {isCalendarExpanded && (
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-5 shadow-sm">
                    {renderCalendarMonth()}
                  </div>
                )}
              </section>

              <hr className="border-outline-variant/40" />

              {/* Reviews block */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-on-surface">Đánh giá khách hàng</h2>
                  {averageRating ? (
                    <div className="flex items-center gap-1 bg-primary/10 px-3 py-1 rounded-full">
                      <span className="material-symbols-outlined text-base text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      <span className="font-bold text-primary text-sm">{averageRating}</span>
                    </div>
                  ) : null}
                </div>
                
                <ReviewList reviews={reviewsList} />
              </section>

            </div>

            {/* RIGHT Panel: Booking Widget */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 shadow-lg space-y-5 lg:sticky lg:top-[100px]">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-on-surface">{displayNightlyPrice.toLocaleString('vi-VN')}đ</span>
                <span className="text-sm text-on-surface-variant">/ đêm</span>
              </div>

              <hr className="border-outline-variant/40" />

              {/* Calendar in card, matching room.html behavior */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm font-semibold text-on-surface">Chọn ngày</p>
                </div>
                {isCalendarExpanded && (
                  <div className="mb-4">
                    {renderCalendarMonth()}
                  </div>
                )}
              </div>

              {/* Selected dates display */}
              <div className="grid grid-cols-2 gap-2">
                <div 
                  className="bg-surface-container rounded-xl px-3 py-2.5 cursor-pointer hover:bg-surface-container-high transition-colors"
                  onClick={() => setIsCalendarExpanded(true)}
                >
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wide">Nhận homestay</p>
                  <p className="text-sm font-semibold text-on-surface mt-0.5">
                    {calCheckIn ? formatDate(calCheckIn) : 'Chưa chọn'}
                  </p>
                </div>
                <div 
                  className="bg-surface-container rounded-xl px-3 py-2.5 cursor-pointer hover:bg-surface-container-high transition-colors"
                  onClick={() => setIsCalendarExpanded(true)}
                >
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wide">Trả homestay</p>
                  <p className="text-sm font-semibold text-on-surface mt-0.5">
                    {calCheckOut ? formatDate(calCheckOut) : 'Chưa chọn'}
                  </p>
                </div>
              </div>

              {/* Surcharges pricing breakdown */}
              {calCheckIn && calCheckOut && priceSummary && (
                <div className="bg-surface-container-low p-3.5 rounded-2xl border border-outline-variant/30 space-y-2.5 text-xs">
                  <div className="flex justify-between text-on-surface-variant items-center">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[15px]">payments</span>
                      Giá thuê gốc ({currentNights} đêm)
                    </span>
                    <span className="font-bold text-on-surface">{priceSummary.baseTotal.toLocaleString('vi-VN')}đ</span>
                  </div>
                  
                  {priceSummary.weekendSurchargeTotal > 0 && (
                    <div className="flex justify-between text-amber-800 bg-amber-50/60 border border-amber-200/40 rounded-xl p-2 items-center">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="material-symbols-outlined text-[15px]">event</span>
                        Phụ thu cuối tuần
                      </span>
                      <span className="font-extrabold">+{priceSummary.weekendSurchargeTotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                  )}

                  {priceSummary.holidaySurchargeTotal > 0 && (
                    <div className="flex justify-between text-red-800 bg-red-50/60 border border-red-200/40 rounded-xl p-2 items-center">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="material-symbols-outlined text-[15px]">celebration</span>
                        Phụ thu ngày lễ
                      </span>
                      <span className="font-extrabold">+{priceSummary.holidaySurchargeTotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                  )}

                  <div className="flex justify-between text-on-surface-variant items-center">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[15px]">receipt_long</span>
                      VAT 8%
                    </span>
                    <span className="font-bold text-secondary">+{priceSummary.vatAmount.toLocaleString('vi-VN')}đ</span>
                  </div>

                  <div className="flex justify-between border-t border-outline-variant/30 pt-2 text-sm font-extrabold text-on-surface">
                    <span>Tổng thanh toán:</span>
                    <span className="text-primary">{priceSummary.totalWithVat.toLocaleString('vi-VN')}đ</span>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="space-y-2 pt-2">
                {calCheckIn && calCheckOut && isCheckingAvailability && (
                  <div className="flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-xs font-semibold text-on-surface-variant">
                    <span className="material-symbols-outlined text-[17px] animate-spin">progress_activity</span>
                    Đang kiểm tra tình trạng căn...
                  </div>
                )}
                {calCheckIn && calCheckOut && availabilityStatus === 'held' && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900">
                    Căn này đang được khách khác giữ đến {heldUntilLabel} ({Math.floor(heldSecondsLeft / 60)}:{String(heldSecondsLeft % 60).padStart(2, '0')}).
                  </div>
                )}
                {calCheckIn && calCheckOut && availabilityStatus === 'booked' && (
                  <div className="rounded-xl border border-error/30 bg-error-container px-3 py-2.5 text-xs font-semibold text-error">
                    Căn này đã có người đặt trong khoảng ngày đã chọn.
                  </div>
                )}
                {calCheckIn && calCheckOut && availabilityStatus === 'maintenance' && (
                  <div className="rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-xs font-semibold text-on-surface-variant">
                    Căn này đang có lịch bảo trì trong khoảng ngày đã chọn.
                  </div>
                )}
                {calCheckIn && calCheckOut && availabilityStatus && availabilityStatus !== 'available' && availableAlternatives.length > 0 && (
                  <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5">
                    <div className="mb-2 text-xs font-semibold text-on-surface-variant">Căn cùng loại còn trống</div>
                    <div className="flex flex-wrap gap-2">
                      {availableAlternatives.map((unit) => (
                        <Link key={unit.id} to={`/homestay/${unit.id}`} className="rounded-lg border border-primary px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/5">
                          {unit.ten_can}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  onClick={handleOpenBookingModal}
                  disabled={availabilityBlocked || isCreatingHold}
                  className="w-full py-3 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isCreatingHold && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
                  {isCreatingHold ? 'Đang giữ căn...' : 'Đặt căn ngay'}
                </button>
                <button
                  id="btn-add-cart-detail"
                  onClick={handleAddToCartDetail}
                  disabled={availabilityBlocked || isCreatingHold}
                  className="w-full py-3 border-2 border-primary text-primary hover:bg-primary/5 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Thêm vào lịch
                </button>
              </div>
            </div>

          </div>

        </div>
      </main>



      <Footer />
    </div>
  );
};

export default HomestayDetail;



