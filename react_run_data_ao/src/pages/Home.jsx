import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

const mapTypeNameToId = (name) => {
  const normalized = name.toLowerCase().trim();
  if (normalized.includes('studio')) return 'studio';
  if (normalized.includes('penthouse')) return 'penthouse';
  if (normalized.includes('hồ bơi') || normalized.includes('ho boi')) return 'pool';
  if (normalized.includes('sân vườn') || normalized.includes('san vuon')) return 'garden';
  if (normalized.includes('gia đình') || normalized.includes('gia dinh')) return 'family';
  
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
};

export default function Home() {
  const { searchState, updateSearchState } = useBooking();
  const { currentUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Local State
  const [rooms, setRooms] = useState([]);
  const [favorites, setFavorites] = useState({});
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Local filter states inside the modal (syncs with searchState upon open)
  const [minPrice, setMinPrice] = useState(searchState.minPrice);
  const [maxPrice, setMaxPrice] = useState(searchState.maxPrice);
  const [minRating, setMinRating] = useState(searchState.minRating);
  const [selectedAmenities, setSelectedAmenities] = useState(searchState.amenities);

  // Track image slider indexes for each card room ID
  const [slideIndexes, setSlideIndexes] = useState({});

  // Sync data
  useEffect(() => {
    // Seeding/Loading listings
    const loadedRooms = HomerAPI.getRooms();
    setRooms(loadedRooms);

    // Sync favorites
    if (isLoggedIn && currentUser?.email) {
      try {
        const savedFavs = JSON.parse(localStorage.getItem(`homer_favorites_${currentUser.email}`) || '{}');
        setFavorites(savedFavs);
      } catch (e) {}
    } else {
      setFavorites({});
    }

    // Load filter states from searchState
    setMinPrice(searchState.minPrice);
    setMaxPrice(searchState.maxPrice);
    setMinRating(searchState.minRating);
    setSelectedAmenities(searchState.amenities);
  }, [searchState, currentUser]);

  // Handle Favorite toggle
  const toggleFavorite = (e, roomId) => {
    e.stopPropagation(); // prevent card click navigation
    if (!isLoggedIn) {
      localStorage.setItem('homer_redirect_after_login', window.location.pathname);
      navigate('/login');
      return;
    }
    const email = currentUser.email;
    const newFavs = { ...favorites, [roomId]: !favorites[roomId] };
    localStorage.setItem(`homer_favorites_${email}`, JSON.stringify(newFavs));
    setFavorites(newFavs);

    // dispatch storage update event for profile updates
    window.dispatchEvent(new Event('storage-update'));
  };

  // Filter Rooms based on global searchState
  const filteredRooms = rooms.filter(room => {
    // 1. Category Filter
    if (searchState.category !== 'all') {
      if (!room.categories.includes(searchState.category)) {
        return false;
      }
    }

    // 2. Favorites Filter
    if (searchState.showOnlyFavorites) {
      if (!favorites[room.id] && !favorites[String(room.id)]) {
        return false;
      }
    }

    // 3. Price Filter
    if (room.price < searchState.minPrice || room.price > searchState.maxPrice) {
      return false;
    }

    // 4. Rating Filter
    if (searchState.minRating !== 'all') {
      const minRate = parseFloat(searchState.minRating);
      if (parseFloat(room.rating) < minRate) {
        return false;
      }
    }

    // 5. Amenities Filter
    if (searchState.amenities && searchState.amenities.length > 0) {
      const hasAll = searchState.amenities.every(amenity => room.amenities.includes(amenity));
      if (!hasAll) return false;
    }

    // 6. Max Guests Filter
    const totalG = searchState.adults + searchState.children;
    if (totalG > 0 && room.maxGuests < totalG) {
      return false;
    }

    // 7. Date Availability Filter
    if (searchState.checkIn && searchState.checkOut) {
      const isAvail = HomerAPI.checkRoomAvailability(room.id, searchState.checkIn, searchState.checkOut);
      if (!isAvail) return false;
    }

    return true;
  });

  // Modal actions
  const openModal = () => {
    setMinPrice(searchState.minPrice);
    setMaxPrice(searchState.maxPrice);
    setMinRating(searchState.minRating);
    setSelectedAmenities(searchState.amenities);
    setShowFilterModal(true);
  };

  const resetFilters = () => {
    setMinPrice(0);
    setMaxPrice(6000000);
    setMinRating('all');
    setSelectedAmenities([]);
    updateSearchState({
      minPrice: 0,
      maxPrice: 6000000,
      minRating: 'all',
      amenities: [],
      showOnlyFavorites: false
    });
    setShowFilterModal(false);
  };

  const applyFilters = () => {
    updateSearchState({
      minPrice,
      maxPrice,
      minRating,
      amenities: selectedAmenities,
      showOnlyFavorites: false // reset favorites filter on regular search apply
    });
    setShowFilterModal(false);
  };

  const handleAmenityChange = (amenity) => {
    if (selectedAmenities.includes(amenity)) {
      setSelectedAmenities(prev => prev.filter(a => a !== amenity));
    } else {
      setSelectedAmenities(prev => [...prev, amenity]);
    }
  };

  // Image Slider actions
  const nextSlide = (e, roomId, totalSlides) => {
    e.stopPropagation();
    setSlideIndexes(prev => ({
      ...prev,
      [roomId]: ((prev[roomId] || 0) + 1) % totalSlides
    }));
  };

  const prevSlide = (e, roomId, totalSlides) => {
    e.stopPropagation();
    setSlideIndexes(prev => ({
      ...prev,
      [roomId]: ((prev[roomId] || 0) - 1 + totalSlides) % totalSlides
    }));
  };

  const formatMoney = (number) => {
    return number.toLocaleString('vi-VN');
  };

  return (
    <>
      <div className="animate-fadeUp pt-[100px] md:pt-[120px] pb-stack-lg max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop">
      
      {/* Category Navigation Bar */}
      <div className="mb-stack-lg relative">
        <div className="flex gap-8 overflow-x-auto hide-scrollbar pb-4 -mx-margin-mobile px-margin-mobile md:mx-0 md:px-0 scroll-smooth">
          
          {/* Category buttons list */}
          {[
            { id: 'all', label: 'Tất cả', icon: 'home' },
            ...HomerAPI.getRoomTypes().map(t => ({
              id: mapTypeNameToId(t.name),
              label: t.name,
              icon: t.icon
            }))
          ].map(cat => {
            const isActive = searchState.category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => updateSearchState({ category: cat.id, showOnlyFavorites: false })}
                className={`flex flex-col items-center gap-2 min-w-max pb-2 border-b-2 transition-all duration-300 ${
                  isActive 
                    ? 'text-on-surface border-on-surface opacity-100 font-bold' 
                    : 'text-on-surface-variant/70 border-transparent hover:text-on-surface hover:border-outline-variant opacity-70 hover:opacity-100'
                }`}
              >
                <span className="material-symbols-outlined text-[28px]">{cat.icon}</span>
                <span className="text-label-sm font-label-sm">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional Filter Button (Desktop) */}
        <div className="hidden md:flex absolute right-0 top-0 bottom-0 items-start bg-gradient-to-l from-surface via-surface to-transparent pl-8">
          <button 
            onClick={openModal}
            className="flex items-center gap-2 border border-outline-variant px-4 py-2 rounded-xl hover:bg-surface-container-low transition-colors text-sm font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Bộ lọc
          </button>
        </div>
      </div>

      {/* Favorites Subheader */}
      {searchState.showOnlyFavorites && (
        <div className="mb-6 flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <div className="flex items-center gap-2 text-primary font-bold">
            <span className="material-symbols-outlined">favorite</span>
            <span className="text-sm">Đang xem: Phòng đã yêu thích của bạn</span>
          </div>
          <button 
            onClick={() => updateSearchState({ showOnlyFavorites: false })}
            className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors underline"
          >
            Xem tất cả phòng
          </button>
        </div>
      )}

      {/* Grid of Listings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
        {filteredRooms.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-on-surface-variant animate-scaleUp">
            {searchState.showOnlyFavorites ? (
              <>
                <span className="material-symbols-outlined text-[64px] mb-4 text-outline-variant" style={{ fontVariationSettings: "'FILL' 0" }}>favorite</span>
                <div className="font-bold text-lg text-on-surface mb-1">Chưa có phòng yêu thích</div>
                <p className="text-sm">Hãy nhấn nút trái tim trên các phòng để thêm vào danh sách yêu thích.</p>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[64px] mb-4 text-outline-variant">search_off</span>
                <div className="font-bold text-lg text-on-surface mb-1">Không tìm thấy phòng phù hợp</div>
                <p className="text-sm">Hãy thử thay đổi ngày nhận/trả phòng hoặc giảm bớt số lượng khách.</p>
              </>
            )}
          </div>
        ) : (
          filteredRooms.map(room => {
            const imagesList = (room.extraImages && room.extraImages.length > 0) ? room.extraImages : [room.image];
            const hasMultipleImages = imagesList.length > 1;
            const slideIndex = slideIndexes[room.id] || 0;
            const isFav = favorites[room.id] === true || favorites[String(room.id)] === true;

            return (
              <div 
                key={room.id}
                onClick={() => navigate(`/room/${room.id}`)}
                className="group cursor-pointer flex flex-col animate-scaleUp"
              >
                {/* Image Wrapper (Slider) */}
                <div className="card-image-wrapper relative aspect-square mb-3 bg-surface-variant overflow-hidden rounded-2xl">
                  
                  {/* Slider Track */}
                  <div 
                    className="flex w-full h-full transition-transform duration-300 ease-out" 
                    style={{ transform: `translateX(-${slideIndex * 100}%)` }}
                  >
                    {imagesList.map((img, idx) => (
                      <img 
                        key={idx}
                        alt={`${room.name} - Ảnh ${idx + 1}`} 
                        className="w-full h-full object-cover flex-shrink-0" 
                        src={img}
                      />
                    ))}
                  </div>

                  {/* Favorite Button */}
                  <button 
                    onClick={(e) => toggleFavorite(e, room.id)}
                    className="absolute top-3 right-3 text-white hover:scale-110 transition-all drop-shadow-md z-20"
                  >
                    <span 
                      className="material-symbols-outlined" 
                      style={{ 
                        fontVariationSettings: `'FILL' ${isFav ? 1 : 0}`, 
                        color: isFav ? '#b90538' : 'white' 
                      }}
                    >
                      favorite
                    </span>
                  </button>

                  {/* Slider Navigation */}
                  {hasMultipleImages && (
                    <>
                      <button 
                        onClick={(e) => prevSlide(e, room.id, imagesList.length)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-on-surface shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 hover:bg-white focus:outline-none"
                      >
                        <span className="material-symbols-outlined text-sm font-bold">chevron_left</span>
                      </button>
                      <button 
                        onClick={(e) => nextSlide(e, room.id, imagesList.length)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-on-surface shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 hover:bg-white focus:outline-none"
                      >
                        <span className="material-symbols-outlined text-sm font-bold">chevron_right</span>
                      </button>
                      <div className="slider-dots absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                        {imagesList.map((_, idx) => (
                          <span 
                            key={idx}
                            className={`slider-dot w-1.5 h-1.5 rounded-full transition-all duration-200 ${
                              idx === slideIndex ? 'bg-white scale-125' : 'bg-white/50'
                            }`}
                          ></span>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Info */}
                <div className="flex justify-between items-start">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface truncate pr-2">{room.name}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="material-symbols-outlined text-sm text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="font-label-sm text-label-sm text-on-surface font-semibold">{room.rating}</span>
                  </div>
                </div>
                <p className="text-on-surface-variant text-sm mt-1 truncate">{room.description}</p>
                <div className="mt-2 flex items-baseline gap-1 mt-auto">
                  <span className="font-bold text-on-surface text-sm">{formatMoney(room.price)}đ</span>
                  <span className="text-on-surface-variant text-xs">/ đêm</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>

    {/* Advanced Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] transition-opacity duration-300 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl w-[450px] max-w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp text-left">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-outline-variant/30 shrink-0">
              <h3 className="font-bold text-base text-on-surface">Bộ lọc tìm kiếm</h3>
              <button 
                onClick={() => setShowFilterModal(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-grow overflow-y-auto p-6 space-y-6">
              {/* Price Filter Section */}
              <div className="flex flex-col gap-3">
                <span className="font-bold text-sm text-on-surface">Khoảng giá (đêm)</span>
                <div className="flex items-center gap-3">
                  <div className="flex-grow flex flex-col border border-outline-variant/30 rounded-2xl p-2 px-3 bg-surface-container-low/20">
                    <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Giá tối thiểu</span>
                    <input 
                      type="number" 
                      value={minPrice}
                      onChange={(e) => setMinPrice(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-transparent border-0 p-0 text-xs font-bold text-primary focus:ring-0 focus:outline-none" 
                      min="0" 
                      step="500000"
                    />
                    <span className="text-[9px] text-on-surface-variant/70 mt-0.5 font-semibold">({minPrice.toLocaleString('vi-VN')}đ)</span>
                  </div>
                  <span className="text-on-surface-variant font-bold">-</span>
                  <div className="flex-grow flex flex-col border border-outline-variant/30 rounded-2xl p-2 px-3 bg-surface-container-low/20">
                    <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Giá tối đa</span>
                    <input 
                      type="number" 
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-transparent border-0 p-0 text-xs font-bold text-primary focus:ring-0 focus:outline-none" 
                      min="0" 
                      step="500000"
                    />
                    <span className="text-[9px] text-on-surface-variant/70 mt-0.5 font-semibold">({maxPrice.toLocaleString('vi-VN')}đ)</span>
                  </div>
                </div>

                {/* Price presets */}
                <div className="flex gap-2 flex-wrap mt-1">
                  {[
                    { label: 'Dưới 1.5M', min: 0, max: 1500000 },
                    { label: '1.5M - 3M', min: 1500000, max: 3000000 },
                    { label: 'Trên 3M', min: 3000000, max: 10000000 }
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => { setMinPrice(preset.min); setMaxPrice(preset.max); }}
                      className="px-3 py-1.5 border border-outline-variant/40 hover:border-primary hover:text-primary rounded-xl text-[10px] font-bold transition-all bg-surface-container-lowest"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rating Filter Section */}
              <div className="flex flex-col gap-3">
                <span className="font-bold text-sm text-on-surface">Đánh giá tối thiểu</span>
                <div className="flex gap-2.5">
                  {[
                    { id: 'all', label: 'Tất cả' },
                    { id: '4.8', label: '★ 4.8+' },
                    { id: '4.9', label: '★ 4.9+' },
                    { id: '5.0', label: '★ 5.0' }
                  ].map(rOpt => {
                    const isSel = minRating === rOpt.id;
                    return (
                      <button
                        key={rOpt.id}
                        type="button"
                        onClick={() => setMinRating(rOpt.id)}
                        className={`px-4 py-2 border rounded-xl text-xs font-bold hover:scale-105 transition-all select-none ${
                          isSel 
                            ? 'bg-primary text-on-primary border-primary shadow-sm shadow-primary/20' 
                            : 'border-outline-variant/60 text-on-surface-variant bg-surface-container-lowest'
                        }`}
                      >
                        {rOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amenities Filter Section */}
              <div className="flex flex-col gap-3">
                <span className="font-bold text-sm text-on-surface">Tiện ích căn hộ</span>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { value: 'wifi', label: 'Wifi miễn phí', icon: 'wifi' },
                    { value: 'pool', label: 'Hồ bơi riêng', icon: 'pool' },
                    { value: 'kitchen', label: 'Bếp & Dụng cụ', icon: 'kitchen' },
                    { value: 'gym', label: 'Phòng tập gym', icon: 'fitness_center' },
                    { value: 'parking', label: 'Chỗ đỗ xe', icon: 'local_parking' },
                    { value: 'ac', label: 'Điều hòa / AC', icon: 'ac_unit' }
                  ].map(am => {
                    const isChecked = selectedAmenities.includes(am.value);
                    return (
                      <button
                        key={am.value}
                        type="button"
                        onClick={() => handleAmenityChange(am.value)}
                        className={`flex items-center gap-2 px-3 py-2.5 border rounded-2xl font-bold transition-all text-[11px] text-left hover:scale-[1.02] ${
                          isChecked 
                            ? 'bg-primary/5 text-primary border-primary' 
                            : 'border-outline-variant/40 text-on-surface-variant hover:border-on-surface bg-surface-container-lowest'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">{am.icon}</span>
                        <span>{am.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Actions - Sticky Footer */}
            <div className="flex justify-between items-center px-6 py-4 border-t border-outline-variant/30 bg-surface-container-lowest shrink-0">
              <button 
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-on-surface-variant hover:text-primary transition-colors underline focus:outline-none"
              >
                Xóa tất cả bộ lọc
              </button>
              <button 
                type="button"
                onClick={applyFilters}
                className="px-6 py-3 bg-primary text-on-primary font-black text-xs rounded-xl hover:opacity-90 transition-opacity focus:outline-none shadow-md shadow-primary/20"
              >
                Áp dụng bộ lọc
              </button>
            </div>

          </div>
        </div>
      )}

    </>
  );
}
