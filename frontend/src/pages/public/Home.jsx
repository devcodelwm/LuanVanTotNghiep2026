import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useCart } from '../../contexts/useCart';
import { useNotification } from '../../contexts/useNotification';
import {
  availabilityService,
  favoritesService,
  homestayCanService,
  homestayTypeService,
  pricingService
} from '../../services';
import { setRedirectAfterLogin } from '../../services/apiStore';
import { DEFAULT_LIMITS } from '../../constants';
import { getStoredSearchState, saveStoredSearchState } from '../../hooks';
import { formatDateVi, parseVietnamDate } from '../../utils/date';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import CalendarMonth from '../../components/calendar/CalendarMonth';
import { CategoryTabs, ListingCard } from '../../components/homestay';
import { FilterModal, QuickBookModal } from '../../components/search';

const LISTINGS_PAGE_SIZE = 16;

const Home = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isLoggedIn, userEmail } = useAuth();
  const { addToCart, cartItems } = useCart();
  const { showToast } = useNotification();

  // Search State & Filter State
  const [searchState, setSearchState] = useState(getStoredSearchState);

  const [currentCategory, setCurrentCategory] = useState(() => {
    const state = getStoredSearchState();
    return state.category || 'all';
  });
  const [favorites, setFavorites] = useState({});

  // Slide index per listing card
  const [slideIndexes, setSlideIndexes] = useState({});
  const [visibleCount, setVisibleCount] = useState(LISTINGS_PAGE_SIZE);

  // Filter Modal State
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempFilters, setTempFilters] = useState({
    minPrice: 0,
    maxPrice: DEFAULT_LIMITS.DEFAULT_MAX_PRICE,
    minRating: 'all',
    amenities: []
  });
  const [quickBookItem, setQuickBookItem] = useState(null);
  const [quickBookCheckIn, setQuickBookCheckIn] = useState(null);
  const [quickBookCheckOut, setQuickBookCheckOut] = useState(null);
  const [quickBookBaseDate, setQuickBookBaseDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [quickBookHoveredDate, setQuickBookHoveredDate] = useState(null);
  const [isQuickBookSubmitting, setIsQuickBookSubmitting] = useState(false);
  const [quickBookCalendarAvailability, setQuickBookCalendarAvailability] = useState({ booked: [], maintenance: [], held: [] });
  const [isQuickBookCalendarLoading, setIsQuickBookCalendarLoading] = useState(false);
  const [availableSearchUnitIds, setAvailableSearchUnitIds] = useState(null);
  const [isSearchAvailabilityLoading, setIsSearchAvailabilityLoading] = useState(false);
  const [searchAvailabilityError, setSearchAvailabilityError] = useState(false);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d;
  }, []);

  const handleOpenFilterModal = () => {
    setTempFilters({
      minPrice: searchState.minPrice !== undefined ? searchState.minPrice : 0,
      maxPrice: searchState.maxPrice !== undefined ? searchState.maxPrice : DEFAULT_LIMITS.DEFAULT_MAX_PRICE,
      minRating: searchState.minRating || 'all',
      amenities: searchState.amenities || []
    });
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setSearchState(prev => {
      const next = { ...prev, ...tempFilters };
      saveStoredSearchState(next);
      return next;
    });
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilters({
      minPrice: 0,
      maxPrice: DEFAULT_LIMITS.DEFAULT_MAX_PRICE,
      minRating: 'all',
      amenities: []
    });
  };

  const handleCategoryChange = (category) => {
    const nextCategory = category === 'all' ? 'all' : String(category);
    setCurrentCategory(nextCategory);
    setSearchState(prev => {
      const next = { ...prev, category: nextCategory === 'all' ? '' : nextCategory };
      saveStoredSearchState(next);
      return next;
    });
  };

  // Check if view=favorites is set
  const showOnlyFavorites = searchParams.get('view') === 'favorites';

  useEffect(() => {
    setVisibleCount(LISTINGS_PAGE_SIZE);
  }, [searchState, currentCategory, showOnlyFavorites]);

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

  useEffect(() => {
    if (showOnlyFavorites && (!isLoggedIn || !userEmail)) {
      showToast('Vui lòng đăng nhập trước khi xem danh sách yêu thích!', 'error');
      setRedirectAfterLogin(`${window.location.pathname}${window.location.search}`);
      navigate('/login?tab=login');
    }
  }, [showOnlyFavorites, isLoggedIn, userEmail, navigate, showToast]);

  // Listen to search triggers from Header
  useEffect(() => {
    const handleSearchTrigger = () => {
      const state = getStoredSearchState();
      setSearchState(state);
      setCurrentCategory(state.category || 'all');
    };
    window.addEventListener('homer-search-trigger', handleSearchTrigger);
    return () => window.removeEventListener('homer-search-trigger', handleSearchTrigger);
  }, []);

  // Fetch lists
  const loaiHomestays = useMemo(() => homestayTypeService.getLoaiHomestays(), []);
  const physicalRooms = useMemo(() => homestayCanService.getPhysicalRooms(), []);

  useEffect(() => {
    const checkIn = searchState.checkIn;
    const checkOut = searchState.checkOut;

    if (!checkIn || !checkOut || showOnlyFavorites) {
      setAvailableSearchUnitIds(null);
      setIsSearchAvailabilityLoading(false);
      setSearchAvailabilityError(false);
      return undefined;
    }

    let active = true;
    const unitIds = physicalRooms
      .filter((unit) => unit.trang_thai === 'hoat_dong')
      .map((unit) => unit.id);

    setAvailableSearchUnitIds(new Set());
    setIsSearchAvailabilityLoading(true);
    setSearchAvailabilityError(false);

    availabilityService.checkRoomAvailability({ unitIds, checkIn, checkOut })
      .then((statuses) => {
        if (!active) return;
        const availableIds = new Set(
          unitIds
            .filter((unitId) => (statuses[String(unitId)] || statuses[unitId])?.status === 'available')
            .map(String)
        );
        setAvailableSearchUnitIds(availableIds);
      })
      .catch((error) => {
        console.warn('Could not load search availability:', error);
        if (active) {
          setAvailableSearchUnitIds(new Set());
          setSearchAvailabilityError(true);
        }
      })
      .finally(() => {
        if (active) setIsSearchAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [physicalRooms, searchState.checkIn, searchState.checkOut, showOnlyFavorites]);

  // Filtered physical rooms (cans)
  const filteredListings = useMemo(() => {
    let results = [];
    const checkIn = searchState.checkIn;
    const checkOut = searchState.checkOut;

    // 1. Get available or physical rooms
    if (checkIn && checkOut) {
      results = availableSearchUnitIds
        ? physicalRooms.filter((unit) => availableSearchUnitIds.has(String(unit.id)))
        : [];
    } else {
      results = physicalRooms;
    }

    // 2. Map to listing data
    results = results.map(can => {
      const loai = loaiHomestays.find(l => String(l.id) === String(can.loai_homestay_id));
      return homestayTypeService.buildListingFromCan(can, loai);
    }).filter(Boolean).filter(item => item.trang_thai !== 'ngung_su_dung');

    // 3. Homestay type tab filter
    if (currentCategory && currentCategory !== 'all' && currentCategory !== '') {
      results = results.filter(item => {
        const cId = String(item.loai_id || item.loai_homestay_id || '');
        const sCat = String(currentCategory);
        return cId === sCat;
      });
    }

    // 4. Guest capacity filter
    const totalGuests = (searchState.adults || 0) + (searchState.children || 0);
    if (totalGuests > 0) {
      results = results.filter(item => item.maxGuests >= totalGuests);
    }

    // 5. Price range filter
    const minPrice = searchState.minPrice !== undefined ? searchState.minPrice : 0;
    const maxPrice = searchState.maxPrice !== undefined ? searchState.maxPrice : DEFAULT_LIMITS.DEFAULT_MAX_PRICE;
    const displayPriceDate = searchState.checkIn || new Date();
    results = results.filter(item => {
      const displayPrice = pricingService.getMonthlyAdjustedBasePrice(item.price, displayPriceDate);
      return displayPrice >= minPrice && displayPrice <= maxPrice;
    });

    // 6. Rating filter
    if (searchState.minRating && searchState.minRating !== 'all') {
      const minRating = parseFloat(searchState.minRating);
      results = results.filter(item => {
        const ratingVal = Number(item.rating && item.rating !== 'undefined' ? item.rating : 0);
        return ratingVal > 0 && ratingVal >= minRating;
      });
    }

    // 7. Amenities filter
    if (searchState.amenities && searchState.amenities.length > 0) {
      results = results.filter(item => {
        return searchState.amenities.every(amenity => item.amenities && item.amenities.includes(amenity));
      });
    }

    // 8. Show only favorites
    if (showOnlyFavorites) {
      const allListings = homestayCanService.getPhysicalRooms()
        .map((can) => {
          const loai = loaiHomestays.find((l) => String(l.id) === String(can.loai_homestay_id));
          return homestayTypeService.buildListingFromCan(can, loai);
        })
        .filter(Boolean)
        .filter((item) => item.trang_thai !== 'ngung_su_dung');

      return allListings.filter((item) => favorites[String(item.canId || item.id)] === true);
    }

    return results;
  }, [availableSearchUnitIds, searchState, currentCategory, showOnlyFavorites, favorites, loaiHomestays, physicalRooms]);

  // Favorites trigger
  const handleToggleFavorite = (itemId, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLoggedIn || !userEmail) {
      showToast('Vui lòng đăng nhập trước khi thêm vào danh sách yêu thích!', 'error');
      setRedirectAfterLogin(`${window.location.pathname}${window.location.search}`);
      navigate('/login?tab=login');
      return;
    }

    const nextFavorites = favoritesService.toggleFavorite(userEmail, itemId);
    setFavorites(nextFavorites);
    showToast(nextFavorites[itemId] ? 'Đã thêm vào danh sách yêu thích' : 'Đã xóa khỏi danh sách yêu thích');
  };

  const prepareBookingItem = (item) => {
    const searchCheckIn = toIsoDateString(searchState.checkIn);
    const searchCheckOut = toIsoDateString(searchState.checkOut);
    const checkInForCart = searchCheckIn || (cartItems[0]?.checkIn ? cartItems[0].checkIn : '');
    const checkOutForCart = searchCheckOut || (cartItems[0]?.checkOut ? cartItems[0].checkOut : '');

    if (!checkInForCart || !checkOutForCart) {
      alert('Vui lòng chọn ngày nhận/trả trên thanh tìm kiếm hoặc mở lên lịch để chọn.');
      return null;
    }

    const checkInDateForCart = parseVietnamDate(checkInForCart);
    const checkOutDateForCart = parseVietnamDate(checkOutForCart);
    if (!checkInDateForCart || !checkOutDateForCart) {
      alert('Ngày nhận/trả không hợp lệ.');
      return null;
    }
    checkInDateForCart.setHours(0, 0, 0, 0);
    checkOutDateForCart.setHours(0, 0, 0, 0);
    if (checkOutDateForCart <= checkInDateForCart) {
      alert('Ngày trả phòng phải sau ngày nhận ít nhất 1 đêm.');
      return null;
    }

    const targetCanId = item.canId || item.id;
    const loaiId = item.loai_id || item.id;
    const isFree = availableSearchUnitIds?.has(String(targetCanId));
    if (!isFree) {
      alert(isSearchAvailabilityLoading
        ? 'Hệ thống đang kiểm tra căn trống. Vui lòng thử lại sau giây lát.'
        : 'Căn homestay này đã có đơn đặt, đang được giữ hoặc có lịch bảo trì trùng với ngày nhận/trả phòng đã chọn!');
      return null;
    }

    return { checkInForCart, checkOutForCart, targetCanId, loaiId };
  };

  // Add to Cart
  const handleAddToCart = (item, e) => {
    e.preventDefault();
    e.stopPropagation();

    const bookingInfo = prepareBookingItem(item);
    if (!bookingInfo) return;

    try {
      addToCart({
        canId: bookingInfo.targetCanId,
        loai_id: bookingInfo.loaiId,
        ten_can: item.ten_can,
        name: item.name,
        price: item.price,
        checkIn: bookingInfo.checkInForCart,
        checkOut: bookingInfo.checkOutForCart,
        image: item.image
      });
      showToast(`Đã thêm căn ${item.ten_can} vào lịch`);
    } catch (err) {
      alert(err.message || 'Không thể thêm căn vào lịch.');
    }
  };

  const holdRoomAndOpenCheckout = async (item, checkIn, checkOut, guestCount) => {
    const unitId = item.canId || item.id;
    const hold = await availabilityService.createRoomHold({
      unitIds: [unitId],
      checkIn,
      checkOut
    });

    navigate('/checkout', {
      state: {
        isCartCheckoutMode: false,
        room: item,
        checkIn,
        checkOut,
        guestCount,
        bookingQuantity: 1,
        holdToken: hold.holdToken,
        holdExpiresAt: hold.expiresAt
      }
    });
  };

  const handleBookNow = async (item, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!searchState.checkIn || !searchState.checkOut) {
      openQuickBookModal(item);
      return;
    }

    const bookingInfo = prepareBookingItem(item);
    if (!bookingInfo) return;

    const guestCount = (searchState.adults || 0) + (searchState.children || 0) + (searchState.infants || 0);

    try {
      await holdRoomAndOpenCheckout(
        item,
        toIsoDateString(bookingInfo.checkInForCart),
        toIsoDateString(bookingInfo.checkOutForCart),
        guestCount
      );
    } catch (error) {
      console.warn('Could not hold room from home:', error);
      showToast('Căn này vừa được khách khác giữ hoặc đặt. Vui lòng chọn căn khác.', 'error');
    }
  };

  const toIsoDateString = (date) => {
    const resolved = parseVietnamDate(date);
    if (!resolved) return '';
    return `${resolved.getFullYear()}-${String(resolved.getMonth() + 1).padStart(2, '0')}-${String(resolved.getDate()).padStart(2, '0')}`;
  };

  const openQuickBookModal = (item) => {
    const initialCheckIn = parseVietnamDate(searchState.checkIn);
    const initialCheckOut = parseVietnamDate(searchState.checkOut);
    if (initialCheckIn) initialCheckIn.setHours(0, 0, 0, 0);
    if (initialCheckOut) initialCheckOut.setHours(0, 0, 0, 0);

    setQuickBookItem(item);
    setQuickBookCheckIn(initialCheckIn);
    setQuickBookCheckOut(initialCheckOut);
    setQuickBookBaseDate(new Date((initialCheckIn || new Date()).getFullYear(), (initialCheckIn || new Date()).getMonth(), 1));
    setQuickBookHoveredDate(null);
  };

  const closeQuickBookModal = () => {
    setQuickBookItem(null);
    setQuickBookCheckIn(null);
    setQuickBookCheckOut(null);
    setQuickBookHoveredDate(null);
  };

  useEffect(() => {
    if (!quickBookItem) {
      setQuickBookCalendarAvailability({ booked: [], maintenance: [], held: [] });
      setIsQuickBookCalendarLoading(false);
      return undefined;
    }

    let active = true;
    const calendarEnd = new Date(maxDate);
    calendarEnd.setDate(calendarEnd.getDate() + 1);
    setQuickBookCalendarAvailability({ booked: [], maintenance: [], held: [] });
    setIsQuickBookCalendarLoading(true);

    availabilityService.getRoomAvailabilityCalendar({
      unitId: quickBookItem.canId || quickBookItem.id,
      from: toIsoDateString(today),
      to: toIsoDateString(calendarEnd)
    })
      .then((data) => {
        if (!active) return;
        setQuickBookCalendarAvailability({
          booked: Array.isArray(data?.booked) ? data.booked : [],
          maintenance: Array.isArray(data?.maintenance) ? data.maintenance : [],
          held: Array.isArray(data?.held) ? data.held : []
        });
      })
      .catch((error) => {
        console.warn('Could not load quick-book availability calendar:', error);
        if (active) showToast('Không thể tải lịch trống của căn. Vui lòng thử lại.', 'error');
      })
      .finally(() => {
        if (active) setIsQuickBookCalendarLoading(false);
      });

    return () => {
      active = false;
    };
  }, [maxDate, quickBookItem, showToast, today]);

  const { quickBookBookedSet, quickBookMaintenanceSet, quickBookHeldSet } = useMemo(() => {
    const bookedSet = new Set();
    const maintenanceSet = new Set();
    const heldSet = new Set();

    const addRange = (targetSet, range) => {
      let date = parseVietnamDate(range?.start);
      const end = parseVietnamDate(range?.end);
      if (!date || !end) return;
      date.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      while (date < end) {
        targetSet.add(date.toDateString());
        date.setDate(date.getDate() + 1);
      }
    };

    quickBookCalendarAvailability.booked.forEach((range) => addRange(bookedSet, range));
    quickBookCalendarAvailability.maintenance.forEach((range) => addRange(maintenanceSet, range));
    quickBookCalendarAvailability.held.forEach((range) => addRange(heldSet, range));

    return {
      quickBookBookedSet: bookedSet,
      quickBookMaintenanceSet: maintenanceSet,
      quickBookHeldSet: heldSet
    };
  }, [quickBookCalendarAvailability]);

  const handleQuickBookDateClick = (date) => {
    const timeVal = date.getTime();

    if (quickBookCheckIn && timeVal === quickBookCheckIn.getTime()) {
      setQuickBookCheckIn(null);
      setQuickBookCheckOut(null);
      return;
    }
    if (quickBookCheckOut && timeVal === quickBookCheckOut.getTime()) {
      setQuickBookCheckIn(null);
      setQuickBookCheckOut(null);
      return;
    }
    if (quickBookCheckIn && quickBookCheckOut) {
      setQuickBookCheckIn(date);
      setQuickBookCheckOut(null);
      return;
    }
    if (quickBookCheckIn && !quickBookCheckOut) {
      if (timeVal < quickBookCheckIn.getTime()) {
        setQuickBookCheckIn(date);
      } else {
        let blocked = false;
        let temp = new Date(quickBookCheckIn);
        while (temp < date) {
          if (quickBookBookedSet.has(temp.toDateString()) || quickBookMaintenanceSet.has(temp.toDateString()) || quickBookHeldSet.has(temp.toDateString())) {
            blocked = true;
            break;
          }
          temp.setDate(temp.getDate() + 1);
        }
        if (blocked) {
          alert('Khong the dat phong vuot qua cac ngay da co khach dat hoac dang bao tri!');
          return;
        }
        if (Math.round((date.getTime() - quickBookCheckIn.getTime()) / 86400000) < 1) {
          alert('Ngay tra phong phai sau ngay nhan it nhat 1 dem!');
          return;
        }
        setQuickBookCheckOut(date);
      }
      return;
    }
    setQuickBookCheckIn(date);
    setQuickBookCheckOut(null);
  };

  const handleConfirmQuickBook = async () => {
    if (!quickBookItem || !quickBookCheckIn || !quickBookCheckOut || isQuickBookSubmitting || isQuickBookCalendarLoading) return;

    const nextSearchState = {
      ...searchState,
      checkIn: toIsoDateString(quickBookCheckIn),
      checkOut: toIsoDateString(quickBookCheckOut),
      adults: 1,
      children: 0,
      infants: 0
    };
    const normalizedSearchState = saveStoredSearchState(nextSearchState);
    setSearchState(normalizedSearchState);

    setIsQuickBookSubmitting(true);
    try {
      await holdRoomAndOpenCheckout(
        quickBookItem,
        toIsoDateString(quickBookCheckIn),
        toIsoDateString(quickBookCheckOut),
        1
      );
      closeQuickBookModal();
    } catch (error) {
      console.warn('Could not hold quick-book room:', error);
      showToast('Căn này vừa được khách khác giữ hoặc đặt. Vui lòng chọn căn khác.', 'error');
    } finally {
      setIsQuickBookSubmitting(false);
    }
  };

  const renderQuickBookCalendar = () => {
    const getQuickBookDayState = (date) => {
      const timeVal = date.getTime();
      const isPast = timeVal < today.getTime();
      const isAfterMax = timeVal > maxDate.getTime();
      const isOccupiedNight = quickBookBookedSet.has(date.toDateString()) || quickBookMaintenanceSet.has(date.toDateString()) || quickBookHeldSet.has(date.toDateString());

      let isSelectable = !isQuickBookCalendarLoading;
      if (isPast || isAfterMax || isQuickBookCalendarLoading) {
        isSelectable = false;
      } else if (quickBookCheckIn && !quickBookCheckOut) {
        if (timeVal <= quickBookCheckIn.getTime()) {
          isSelectable = timeVal === quickBookCheckIn.getTime();
        } else {
          let blocked = false;
          const temp = new Date(quickBookCheckIn);
          while (temp.getTime() < timeVal) {
            if (quickBookBookedSet.has(temp.toDateString()) || quickBookMaintenanceSet.has(temp.toDateString()) || quickBookHeldSet.has(temp.toDateString())) {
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
      const isCheckIn = quickBookCheckIn && timeVal === quickBookCheckIn.getTime();
      const isCheckOut = quickBookCheckOut && timeVal === quickBookCheckOut.getTime();
      const inRange = quickBookCheckIn && quickBookCheckOut && timeVal > quickBookCheckIn.getTime() && timeVal < quickBookCheckOut.getTime();
      const hovered = quickBookCheckIn && !quickBookCheckOut && quickBookHoveredDate && timeVal > quickBookCheckIn.getTime() && timeVal <= quickBookHoveredDate.getTime();

      if (!isSelectable) {
        if (isPast || isAfterMax || isQuickBookCalendarLoading) cls += 'disabled text-on-surface-variant/30 opacity-40 cursor-not-allowed pointer-events-none';
        else if (quickBookBookedSet.has(date.toDateString())) cls += 'disabled booked-date cursor-not-allowed pointer-events-none';
        else if (quickBookMaintenanceSet.has(date.toDateString())) cls += 'disabled maintenance-date cursor-not-allowed pointer-events-none';
        else if (quickBookHeldSet.has(date.toDateString())) cls += 'disabled held-date cursor-not-allowed pointer-events-none';
        else cls += 'disabled text-on-surface-variant/20 opacity-30 cursor-not-allowed pointer-events-none';
      } else if (isCheckIn || isCheckOut) {
        cls += 'selected';
      } else if (inRange || hovered) {
        cls += 'in-range';
      }

      return {
        className: cls,
        disabled: !isSelectable,
        selectable: isSelectable
      };
    };

    return (
      <CalendarMonth
        baseDate={quickBookBaseDate}
        showNavigation
        onPreviousMonth={() => setQuickBookBaseDate(new Date(quickBookBaseDate.getFullYear(), quickBookBaseDate.getMonth() - 1, 1))}
        onNextMonth={() => setQuickBookBaseDate(new Date(quickBookBaseDate.getFullYear(), quickBookBaseDate.getMonth() + 1, 1))}
        getDayState={getQuickBookDayState}
        onDayClick={handleQuickBookDateClick}
        onDayMouseEnter={(date) => {
          if (quickBookCheckIn && !quickBookCheckOut) setQuickBookHoveredDate(date);
        }}
        onDayMouseLeave={() => setQuickBookHoveredDate(null)}
      />
    );
  };
  // Image slider handlers
  const handlePrevSlide = (itemId, imgCount, e) => {
    e.preventDefault();
    e.stopPropagation();
    const current = slideIndexes[itemId] || 0;
    const next = (current - 1 + imgCount) % imgCount;
    setSlideIndexes(prev => ({ ...prev, [itemId]: next }));
  };

  const handleNextSlide = (itemId, imgCount, e) => {
    e.preventDefault();
    e.stopPropagation();
    const current = slideIndexes[itemId] || 0;
    const next = (current + 1) % imgCount;
    setSlideIndexes(prev => ({ ...prev, [itemId]: next }));
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Header />

      {/* Main container */}
      <main className="flex-grow max-w-[1600px] w-full mx-auto px-margin-mobile md:px-margin-desktop pt-[100px] pb-12 flex flex-col gap-6">
        
        {/* Category filters & Toggle button */}
        {!showOnlyFavorites && (
          <div className="w-full border-b border-outline-variant/30 pb-1 flex items-center justify-between gap-4 relative">
            <CategoryTabs
              categories={loaiHomestays}
              activeCategory={currentCategory}
              onChange={handleCategoryChange}
            />

            {/* Optional Filter Button on the right */}
            <div className="hidden md:flex absolute right-0 top-0 bottom-0 items-start bg-gradient-to-l from-surface via-surface to-transparent pl-8">
              <button
                onClick={handleOpenFilterModal}
                className="flex items-center gap-2 border border-outline-variant px-4 py-2 rounded-xl hover:bg-surface-container-low transition-colors text-sm font-medium"
              >
                <span className="material-symbols-outlined text-[18px]">tune</span>
                Bộ lọc
              </button>
            </div>
          </div>
        )}

        {/* Header summary when Favorites view is enabled */}
        {showOnlyFavorites && (
          <div className="flex flex-col items-start gap-1 select-none text-left mb-2">
            <span className="font-extrabold text-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[24px]">favorite</span>
                  Căn yêu thích
            </span>
            <span className="text-xs text-on-surface-variant">Danh sách các căn homestay bạn đã lưu lại.</span>
          </div>
        )}

        {/* Listings Grid */}
        <div id="listings-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10 text-left">
          {isSearchAvailabilityLoading && !showOnlyFavorites ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-on-surface-variant">
              <span className="material-symbols-outlined mb-3 animate-spin text-[40px] text-primary">progress_activity</span>
                  <div className="text-sm font-bold text-on-surface">Đang kiểm tra căn trống...</div>
            </div>
          ) : searchAvailabilityError && !showOnlyFavorites ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-on-surface-variant">
              <span className="material-symbols-outlined mb-3 text-[48px] text-error">cloud_off</span>
                  <div className="font-bold text-on-surface">Không thể kiểm tra căn trống</div>
              <p className="mt-1 text-sm">Vui lòng thử tìm kiếm lại.</p>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-on-surface-variant animate-scaleUp">
              {showOnlyFavorites ? (
                <>
                  <span className="material-symbols-outlined text-[64px] mb-4 text-outline-variant">favorite</span>
                  <div className="font-bold text-lg text-on-surface mb-1">Chưa có căn yêu thích</div>
                  <p className="text-sm">Hãy nhấn nút trái tim trên các căn để thêm vào danh sách yêu thích.</p>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[64px] mb-4 text-outline-variant">search_off</span>
                  <div className="font-bold text-lg text-on-surface mb-1">Không tìm thấy căn phù hợp</div>
                  <p className="text-sm">Hãy thử thay đổi ngày nhận/trả phòng hoặc giảm bớt số lượng khách.</p>
                </>
              )}
            </div>
          ) : (
            <>
              {filteredListings.slice(0, visibleCount).map(item => {
                const itemId = item.canId || item.id;
                const displayPrice = pricingService.getMonthlyAdjustedBasePrice(item.price, searchState.checkIn || new Date());

                return (
                  <ListingCard
                    key={itemId}
                    item={item}
                    imageIndex={slideIndexes[itemId] || 0}
                    displayPrice={displayPrice}
                    isFavorite={favorites[String(itemId)] === true}
                    onToggleFavorite={(listing, event) => handleToggleFavorite(listing.canId || listing.id, event)}
                    onPreviousImage={(listing, imageCount, event) => handlePrevSlide(listing.canId || listing.id, imageCount, event)}
                    onNextImage={(listing, imageCount, event) => handleNextSlide(listing.canId || listing.id, imageCount, event)}
                    onBookNow={handleBookNow}
                    onAddToCart={handleAddToCart}
                  />
                );
              })}
              
              {filteredListings.length > visibleCount && (
                <div className="col-span-full mt-6 flex justify-center pb-4">
                  <button
                    onClick={() => setVisibleCount(prev => prev + LISTINGS_PAGE_SIZE)}
                    className="px-6 py-3 rounded-full bg-surface-container border border-outline-variant text-on-surface font-bold hover:bg-surface-variant transition-colors shadow-sm cursor-pointer"
                  >
                    Hiển thị thêm
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <QuickBookModal
        open={Boolean(quickBookItem)}
        item={quickBookItem}
        checkInLabel={formatDateVi(quickBookCheckIn, 'Chưa chọn')}
        checkOutLabel={formatDateVi(quickBookCheckOut, 'Chưa chọn')}
        calendar={renderQuickBookCalendar()}
        canSubmit={Boolean(quickBookCheckIn && quickBookCheckOut && !isQuickBookCalendarLoading)}
        isSubmitting={isQuickBookSubmitting}
        onClear={() => {
          setQuickBookCheckIn(null);
          setQuickBookCheckOut(null);
          setQuickBookHoveredDate(null);
        }}
        onClose={closeQuickBookModal}
        onSubmit={handleConfirmQuickBook}
      />

      <FilterModal
        open={showFilterModal}
        filters={tempFilters}
        onChange={setTempFilters}
        onReset={handleResetFilters}
        onApply={handleApplyFilters}
        onClose={() => setShowFilterModal(false)}
      />

      <Footer />
    </div>
  );
};

export default Home;





