import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

const formatDateDMY = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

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

export default function ManagerDashboard() {
  const { currentUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Guard routing
  useEffect(() => {
    if (!isLoggedIn || (currentUser?.role !== 'quanly' && currentUser?.role !== 'admin')) {
      navigate('/login');
    }
  }, [isLoggedIn, currentUser, navigate]);

  // Tab State
  const [activeTab, setActiveTab] = useState('rooms'); // rooms, types, approvals, onsite_booking, coupons, reviews

  // Data States
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Search & Filters
  const [roomSearch, setRoomSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('all'); // all, Chờ xác nhận, Đã xác nhận, Đang yêu cầu hủy đơn, Đã hủy
  const [approvalSearch, setApprovalSearch] = useState('');
  const [approvalCheckIn, setApprovalCheckIn] = useState('');
  const [approvalCheckOut, setApprovalCheckOut] = useState('');

  // Form states - Room Add/Edit
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [formRoomName, setFormRoomName] = useState('');
  const [formRoomPrice, setFormRoomPrice] = useState(1000000);
  const [formRoomMaxGuests, setFormRoomMaxGuests] = useState(2);
  const [formRoomFloor, setFormRoomFloor] = useState(1);
  const [formRoomArea, setFormRoomArea] = useState(40);
  const [formRoomBedrooms, setFormRoomBedrooms] = useState(1);
  const [formRoomBathrooms, setFormRoomBathrooms] = useState(1);
  const [formRoomDescription, setFormRoomDescription] = useState('');
  const [formRoomImage, setFormRoomImage] = useState('');
  const [formRoomExtraImages, setFormRoomExtraImages] = useState([]);
  const [formRoomAmenities, setFormRoomAmenities] = useState([]);
  const [formRoomCategories, setFormRoomCategories] = useState([]);

  // Form states - Type Add/Edit
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [editingTypeIdx, setEditingTypeIdx] = useState(null); // index in roomTypes array
  const [formTypeName, setFormTypeName] = useState('');
  const [formTypeIcon, setFormTypeIcon] = useState('hotel');
  const typeFormRef = useRef(null);

  // Form states - Coupon Add/Edit
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [editingCouponCode, setEditingCouponCode] = useState(null); // null if adding, coupon code if editing
  const [formCouponCode, setFormCouponCode] = useState('');
  const [formCouponDiscount, setFormCouponDiscount] = useState(10);
  const [formCouponMinPrice, setFormCouponMinPrice] = useState(500000);
  const [formCouponMaxDiscount, setFormCouponMaxDiscount] = useState(200000);
  const [formCouponLimit, setFormCouponLimit] = useState('');
  const [formCouponStartDate, setFormCouponStartDate] = useState('');
  const [formCouponEndDate, setFormCouponEndDate] = useState('');

  // Room Maintenance Modal States
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintRoom, setMaintRoom] = useState(null);
  const [maintCheckIn, setMaintCheckIn] = useState(null);
  const [maintCheckOut, setMaintCheckOut] = useState(null);
  const [maintHoveredDate, setMaintHoveredDate] = useState(null);
  const [maintCalMonth, setMaintCalMonth] = useState(new Date());
  const [maintNote, setMaintNote] = useState('');

  // Review Image Lightbox State
  const [selectedReviewImg, setSelectedReviewImg] = useState(null);

  // Edit Booking Modal States
  const [showEditBookingModal, setShowEditBookingModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null); // full booking object
  const [ebCheckIn, setEbCheckIn] = useState(null);
  const [ebCheckOut, setEbCheckOut] = useState(null);
  const [ebHoveredDate, setEbHoveredDate] = useState(null);
  const [ebCalMonth, setEbCalMonth] = useState(new Date());
  const [ebCustName, setEbCustName] = useState('');
  const [ebCustPhone, setEbCustPhone] = useState('');
  const [ebCustEmail, setEbCustEmail] = useState('');
  const [ebCustNation, setEbCustNation] = useState('');
  const [ebDepositPercent, setEbDepositPercent] = useState(100);
  const [ebSpecialRequest, setEbSpecialRequest] = useState('');
  const [ebSelectedCoupon, setEbSelectedCoupon] = useState(''); // mã giảm giá mới

  // Onsite Booking States
  const [obsRoomId, setObsRoomId] = useState('');
  const [obsCheckIn, setObsCheckIn] = useState(null);
  const [obsCheckOut, setObsCheckOut] = useState(null);
  const [obsHoveredDate, setObsHoveredDate] = useState(null);
  const [obsCalMonth, setObsCalMonth] = useState(new Date());
  const [obsCustName, setObsCustName] = useState('');
  const [obsCustPhone, setObsCustPhone] = useState('');
  const [obsCustEmail, setObsCustEmail] = useState('guest@homer.com');
  const [obsCustNation, setObsCustNation] = useState('Việt Nam');
  const [obsPayMethod, setObsPayMethod] = useState('cash'); // cash, bank_transfer
  const [obsSelectedCoupon, setObsSelectedCoupon] = useState('');
  const [obsDepositPercent, setObsDepositPercent] = useState(100);
  const [obsDepositInput, setObsDepositInput] = useState('');
  const [obsPassword, setObsPassword] = useState('');
  const [obsEmailExists, setObsEmailExists] = useState(false);

  const handleObsEmailChange = (email) => {
    setObsCustEmail(email);
    const existingUsers = HomerAPI.getUsers ? HomerAPI.getUsers() : JSON.parse(localStorage.getItem('homer_users') || '[]');
    const foundUser = existingUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (foundUser) {
      setObsEmailExists(true);
      setObsPassword('');
      // Also load profile for more fields (phone, nation)
      const profile = HomerAPI.getUserProfile ? HomerAPI.getUserProfile(email) : {};
      const merged = { ...foundUser, ...profile };
      if (merged.name) setObsCustName(merged.name);
      if (merged.phone) setObsCustPhone(merged.phone);
      if (merged.nation || merged.nationality) setObsCustNation(merged.nation || merged.nationality);
    } else {
      setObsEmailExists(false);
    }
  };

  const handleObsDepositPercentChange = (val) => {
    const raw = val.replace(/[^0-9.]/g, '');
    const pct = Math.min(100, Math.max(0, parseFloat(raw) || 0));
    setObsDepositPercent(pct);
    if (obsRoomId && obsCheckIn && obsCheckOut) {
      const targetRoom = rooms.find(r => String(r.id) === String(obsRoomId));
      if (targetRoom) {
        const nights = Math.max(1, Math.round((obsCheckOut.getTime() - obsCheckIn.getTime()) / (1000 * 60 * 60 * 24)));
        const basePrice = nights * targetRoom.price;
        const serviceFee = Math.round(basePrice * 0.08);
        const total = basePrice + serviceFee;
        setObsDepositInput(Math.round(total * pct / 100).toLocaleString('vi-VN'));
      }
    }
  };

  const handleObsDepositAmountChange = (val) => {
    const raw = val.replace(/[^0-9]/g, '');
    setObsDepositInput(Number(raw).toLocaleString('vi-VN'));
    if (obsRoomId && obsCheckIn && obsCheckOut) {
      const targetRoom = rooms.find(r => String(r.id) === String(obsRoomId));
      if (targetRoom) {
        const nights = Math.max(1, Math.round((obsCheckOut.getTime() - obsCheckIn.getTime()) / (1000 * 60 * 60 * 24)));
        const basePrice = nights * targetRoom.price;
        const serviceFee = Math.round(basePrice * 0.08);
        const total = basePrice + serviceFee;
        const amountNum = parseInt(raw) || 0;
        const pct = total > 0 ? Math.round((amountNum / total) * 100) : 0;
        setObsDepositPercent(Math.min(100, pct));
      }
    }
  };

  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Sync data from LocalStorage
  const loadAllData = () => {
    setRooms(HomerAPI.getRooms());
    setRoomTypes(HomerAPI.getRoomTypes());
    setBookings(HomerAPI.getBookings());
    setCoupons(HomerAPI.getCoupons());
    setReviews(HomerAPI.getReviews());
  };

  useEffect(() => {
    loadAllData();
  }, [activeTab]);

  if (!currentUser) return null;

  // Image upload compression
  const compressImage = (file, maxWidth = 800, maxHeight = 600, quality = 0.7) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL('image/jpeg', quality);
          resolve(base64);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  // --- CRUD ROOMS ---
  const handleRoomImagesChange = async (e) => {
    const files = Array.from(e.target.files);
    const list = [];
    for (let file of files) {
      const b64 = await compressImage(file);
      list.push(b64);
    }
    if (list.length === 0) return;

    if (!formRoomImage) {
      setFormRoomImage(list[0]);
      setFormRoomExtraImages(prev => [...prev, ...list.slice(1)]);
    } else {
      setFormRoomExtraImages(prev => [...prev, ...list]);
    }
  };

  const handleRemoveImage = (index) => {
    if (index === 0) {
      if (formRoomExtraImages.length > 0) {
        setFormRoomImage(formRoomExtraImages[0]);
        setFormRoomExtraImages(prev => prev.slice(1));
      } else {
        setFormRoomImage('');
      }
    } else {
      const extraIndex = index - 1;
      setFormRoomExtraImages(prev => prev.filter((_, idx) => idx !== extraIndex));
    }
  };

  const handleAmenitiesCheckbox = (key) => {
    setFormRoomAmenities(prev => 
      prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]
    );
  };

  const handleCategoriesCheckbox = (key) => {
    setFormRoomCategories(prev => 
      prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]
    );
  };

  const openAddRoom = () => {
    setEditingRoomId(null);
    setFormRoomName('');
    setFormRoomPrice(1200000);
    setFormRoomMaxGuests(2);
    setFormRoomFloor(1);
    setFormRoomArea(40);
    setFormRoomBedrooms(1);
    setFormRoomBathrooms(1);
    setFormRoomDescription('');
    setFormRoomImage('');
    setFormRoomExtraImages([]);
    setFormRoomAmenities(['wifi', 'ac']);
    setFormRoomCategories(['studio']);
    setShowRoomForm(true);
  };

  const openEditRoom = (room) => {
    setEditingRoomId(room.id);
    setFormRoomName(room.name);
    setFormRoomPrice(room.price);
    setFormRoomMaxGuests(room.maxGuests);
    setFormRoomFloor(room.floor);
    setFormRoomArea(room.area);
    setFormRoomBedrooms(room.bedrooms || 1);
    setFormRoomBathrooms(room.bathrooms || 1);
    setFormRoomDescription(room.description);
    setFormRoomImage(room.image);
    setFormRoomExtraImages(room.extraImages || []);
    setFormRoomAmenities(room.amenities || []);
    setFormRoomCategories(room.categories || []);
    setShowRoomForm(true);
  };

  const handleRoomSubmit = (e) => {
    e.preventDefault();
    if (!formRoomName.trim()) {
      alert('Vui lòng nhập tên phòng!');
      return;
    }
    if (!formRoomImage) {
      alert('Vui lòng tải lên hình ảnh đại diện của phòng!');
      return;
    }

    const nextId = editingRoomId || (rooms.length > 0 ? Math.max(...rooms.map(r => r.id)) + 1 : 1);
    const newRoom = {
      id: nextId,
      name: formRoomName.trim(),
      price: parseInt(formRoomPrice) || 0,
      maxGuests: parseInt(formRoomMaxGuests) || 1,
      floor: parseInt(formRoomFloor) || 1,
      area: parseInt(formRoomArea) || 0,
      bedrooms: parseInt(formRoomBedrooms) || 1,
      bathrooms: parseInt(formRoomBathrooms) || 1,
      description: formRoomDescription.trim(),
      image: formRoomImage,
      extraImages: formRoomExtraImages,
      amenities: formRoomAmenities,
      categories: formRoomCategories,
      rating: editingRoomId ? rooms.find(r => r.id === editingRoomId)?.rating || "4.8" : "4.8"
    };

    HomerAPI.saveRoom(newRoom);
    setShowRoomForm(false);
    loadAllData();
    showToast(editingRoomId ? 'Cập nhật phòng thành công!' : 'Thêm phòng mới thành công!');
  };

  const handleRoomDelete = (id) => {
    // Check if there are active bookings
    const active = bookings.filter(b => 
      String(b.roomId) === String(id) && 
      (b.status === 'Chờ xác nhận' || b.status === 'Đã xác nhận' || b.status === 'Đang yêu cầu hủy đơn')
    );

    if (active.length > 0) {
      const details = active.map((b, i) => `${i+1}. Đơn ${b.code} (Khách: ${b.customerName}, từ ${b.checkIn} đến ${b.checkOut})`).join('\n');
      alert(`Không thể xóa phòng vì có ${active.length} đơn đặt phòng hoạt động liên kết:\n\n${details}\n\nVui lòng hoàn thành hoặc duyệt hủy đơn hàng trước khi xóa phòng.`);
      return;
    }

    if (!confirm('Bạn có chắc chắn muốn xóa phòng này?')) return;
    HomerAPI.deleteRoom(id);
    loadAllData();
    showToast('Xóa phòng thành công!');
  };

  // --- CRUD ROOM TYPES ---
  const openAddType = () => {
    setEditingTypeIdx(null);
    setFormTypeName('');
    setFormTypeIcon('hotel');
    setShowTypeForm(true);
    setTimeout(() => typeFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const openEditType = (t, idx) => {
    setEditingTypeIdx(idx);
    setFormTypeName(t.name);
    setFormTypeIcon(t.icon || 'hotel');
    setShowTypeForm(true);
    setTimeout(() => typeFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const handleTypeSubmit = (e) => {
    e.preventDefault();
    if (!formTypeName.trim()) return;

    if (editingTypeIdx !== null) {
      // Edit existing: remove old, save new at same position
      const oldType = roomTypes[editingTypeIdx];
      const newName = formTypeName.trim();
      const updated = roomTypes.map((t, i) => i === editingTypeIdx ? { name: newName, icon: formTypeIcon } : t);
      // Delete old name entry then re-save all
      HomerAPI.deleteRoomType(oldType.name);
      updated.forEach(t => HomerAPI.saveRoomType(t));

      // Propagate rename to existing rooms using this type ID
      const oldTypeId = mapTypeNameToId(oldType.name);
      const newTypeId = mapTypeNameToId(newName);
      if (oldTypeId !== newTypeId) {
        rooms.forEach(r => {
          if ((r.categories || []).includes(oldTypeId)) {
            const updatedCats = r.categories.map(c => c === oldTypeId ? newTypeId : c);
            HomerAPI.saveRoom({ ...r, categories: updatedCats });
          }
        });
      }
    } else {
      HomerAPI.saveRoomType({
        name: formTypeName.trim(),
        icon: formTypeIcon
      });
    }

    setFormTypeName('');
    setEditingTypeIdx(null);
    setShowTypeForm(false);
    loadAllData();
    showToast(editingTypeIdx !== null ? 'Cập nhật loại phòng thành công!' : 'Thêm loại phòng thành công!');
  };

  const handleTypeDelete = (name) => {
    const typeId = mapTypeNameToId(name);
    const usedByRoom = rooms.find(r => (r.categories || []).includes(typeId));
    if (usedByRoom) {
      alert(`Không thể xóa loại phòng "${name}" vì đang có căn hộ thuộc loại này (Ví dụ: ${usedByRoom.name}).\nVui lòng đổi danh mục lọc của căn hộ đó trước khi xóa.`);
      return;
    }

    if (!confirm(`Bạn muốn xóa loại phòng "${name}"?`)) return;
    HomerAPI.deleteRoomType(name);
    loadAllData();
    showToast('Xóa loại phòng thành công!');
  };

  // --- APPROVALS ACTION ---
  const handleApproveBooking = (userEmail, idx) => {
    HomerAPI.updateBookingStatus(userEmail, idx, 'Đã xác nhận');
    loadAllData();
    showToast('Đã duyệt đơn đặt phòng!');
  };

  const handleRejectBooking = (b) => {
    if (!confirm(`Xác nhận TỪ CHỐI / HỦY BỎ đơn đặt phòng này (Chưa duyệt)?\n\nThông tin khách hàng:\n- Họ tên: ${b.customerName || 'N/A'}\n- SĐT: ${b.customerPhone || 'N/A'}\n- Tiền cọc hoàn trả: ${(b.depositPaid || 0).toLocaleString('vi-VN')}đ (Từ chối duyệt - Hoàn 100%)`)) return;
    HomerAPI.updateBookingStatus(b.userEmail, b.userBookingIndex, 'Đã hủy', `Hoàn cọc: ${(b.depositPaid || 0).toLocaleString('vi-VN')}đ (Từ chối duyệt - Hoàn 100%)`);
    loadAllData();
    showToast('Đã từ chối đơn đặt phòng và hoàn 100% cọc!');
  };

  const handleApproveCancel = (b) => {
    const isRefundable = b.refundInfo?.toLowerCase().includes('hoàn cọc 100%');
    const refundVal = isRefundable ? b.depositPaid : 0;
    
    if (!confirm(`Xác nhận phê duyệt yêu cầu hủy đơn từ khách hàng?\n\nThông tin khách hàng:\n- Họ tên: ${b.customerName || 'N/A'}\n- SĐT: ${b.customerPhone || 'N/A'}\n- Tiền cọc hoàn trả (Theo chính sách): ${refundVal.toLocaleString('vi-VN')}đ`)) return;
    
    HomerAPI.updateBookingStatus(b.userEmail, b.userBookingIndex, 'Yêu cầu hủy đã duyệt', b.refundInfo || `Không hoàn cọc 0đ (Khách hủy trễ < 7 ngày)`);
    loadAllData();
    showToast('Đã duyệt yêu cầu hủy của khách theo chính sách!');
  };

  const handleCancelApprovedBooking = (b) => {
    if (!confirm(`Xác nhận hủy chủ động đơn đặt phòng này (Đã duyệt trước đó)?\n\nThông tin khách hàng:\n- Họ tên: ${b.customerName || 'N/A'}\n- SĐT: ${b.customerPhone || 'N/A'}\n- Tiền cọc hoàn trả: ${(b.depositPaid || 0).toLocaleString('vi-VN')}đ (Quản lý chủ động hủy - Hoàn 100%)`)) return;
    HomerAPI.updateBookingStatus(b.userEmail, b.userBookingIndex, 'Yêu cầu hủy đã duyệt', `Hoàn cọc: ${(b.depositPaid || 0).toLocaleString('vi-VN')}đ (Quản lý chủ động hủy - Hoàn 100%)`);
    loadAllData();
    showToast('Đã hủy đơn đã duyệt và hoàn cọc 100%!');
  };

  // --- EDIT BOOKING ---
  const openEditBooking = (b) => {
    setEditingBooking(b);
    const ci = b.checkIn ? new Date(b.checkIn) : null;
    const co = b.checkOut ? new Date(b.checkOut) : null;
    if (ci) ci.setHours(0,0,0,0);
    if (co) co.setHours(0,0,0,0);
    setEbCheckIn(ci);
    setEbCheckOut(co);
    setEbCalMonth(ci ? new Date(ci.getFullYear(), ci.getMonth(), 1) : new Date());
    setEbCustName(b.customerName || '');
    setEbCustPhone(b.customerPhone || '');
    setEbCustEmail(b.customerEmail || '');
    setEbCustNation(b.customerNation || 'Việt Nam');
    setEbDepositPercent(b.depositPercent ?? 100);
    setEbSpecialRequest(b.specialRequest || '');
    setEbSelectedCoupon(b.discountCode || '');
    setEbHoveredDate(null);
    setShowEditBookingModal(true);
  };

  const isEbDateDisabled = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;
    if (!editingBooking) return false;
    const dayMs = date.getTime();
    // Block dates booked by OTHER bookings for same room (excluding current booking)
    const sameRoom = bookings.filter(bk =>
      String(bk.roomId) === String(editingBooking.roomId) &&
      bk.code !== editingBooking.code &&
      (bk.status === 'Đã xác nhận' || bk.status === 'Chờ xác nhận')
    );
    return sameRoom.some(bk => {
      const s = new Date(bk.checkIn); s.setHours(0,0,0,0);
      const e = new Date(bk.checkOut); e.setHours(0,0,0,0);
      return dayMs >= s.getTime() && dayMs < e.getTime();
    });
  };

  const handleEbDayClick = (day) => {
    if (isEbDateDisabled(day)) return;
    if (ebCheckIn && ebCheckOut) { setEbCheckIn(day); setEbCheckOut(null); return; }
    if (!ebCheckIn) { setEbCheckIn(day); return; }
    if (day > ebCheckIn) { setEbCheckOut(day); }
    else { setEbCheckIn(day); setEbCheckOut(null); }
  };

  const getEbCalendarDays = () => {
    const year = ebCalMonth.getFullYear(), month = ebCalMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < offset; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(new Date(year, month, i));
    return days;
  };

  const handleEditBookingSave = () => {
    if (!editingBooking) return;
    if (!ebCheckIn || !ebCheckOut) { alert('Vui lòng chọn ngày nhận và trả phòng!'); return; }
    const formatDateStr = (d) => {
      const off = d.getTimezoneOffset();
      return new Date(d.getTime() - off * 60000).toISOString().substring(0, 10);
    };
    const nights = Math.max(1, Math.round((ebCheckOut - ebCheckIn) / 86400000));
    const room = rooms.find(r => String(r.id) === String(editingBooking.roomId));
    const basePrice = nights * (room?.price || 0);
    const serviceFee = Math.round(basePrice * 0.08);
    const rawTotal = basePrice + serviceFee;

    // Apply coupon
    let discountAmount = 0;
    let discountCode = '';
    if (ebSelectedCoupon) {
      const coupon = coupons.find(c => c.code === ebSelectedCoupon);
      if (coupon && rawTotal >= coupon.minPrice) {
        discountAmount = Math.min(Math.round(rawTotal * coupon.discount / 100), coupon.maxDiscount || Infinity);
        discountCode = coupon.code;
      }
    }
    const total = rawTotal - discountAmount;

    // Giữ số tiền cọc cũ đã nộp
    const originalDepositPaid = editingBooking.depositPaid || 0;
    // Số tiền còn lại cần trả (nếu tổng mới lớn hơn cọc cũ)
    const remainingToPay = Math.max(0, total - originalDepositPaid);

    const updated = {
      checkIn: formatDateStr(ebCheckIn),
      checkOut: formatDateStr(ebCheckOut),
      nights,
      basePrice,
      serviceFee,
      discountCode,
      discountAmount,
      totalPrice: total,
      depositPaid: originalDepositPaid, // giữ nguyên số cọc cũ
      depositPercent: Math.round(originalDepositPaid / total * 100),
      remainingToPay, // số còn lại cần nộp
      customerName: ebCustName.trim(),
      customerPhone: ebCustPhone.trim(),
      customerEmail: ebCustEmail.trim(),
      customerNation: ebCustNation.trim(),
      specialRequest: ebSpecialRequest.trim(),
    };
    HomerAPI.updateBooking(editingBooking.userEmail, editingBooking.userBookingIndex, updated);
    setShowEditBookingModal(false);
    setEditingBooking(null);
    loadAllData();
    showToast('Cập nhật đơn đặt phòng thành công!');
  };

  // --- CRUD COUPONS ---
  const handleOpenAddCoupon = () => {
    setFormCouponCode('');
    setFormCouponDiscount(10);
    setFormCouponMinPrice(500000);
    setFormCouponMaxDiscount(200000);
    setFormCouponLimit('');
    setFormCouponStartDate('');
    setFormCouponEndDate('');
    setEditingCouponCode(null);
    setShowCouponForm(true);
  };

  const handleOpenEditCoupon = (c) => {
    setFormCouponCode(c.code);
    setFormCouponDiscount(c.discount);
    setFormCouponMinPrice(c.minPrice);
    setFormCouponMaxDiscount(c.maxDiscount);
    setFormCouponLimit(c.limit !== undefined && c.limit !== null ? c.limit : '');
    setFormCouponStartDate(c.startDate || '');
    setFormCouponEndDate(c.endDate || '');
    setEditingCouponCode(c.code);
    setShowCouponForm(true);
  };

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    if (!formCouponCode.trim()) return;

    if (formCouponStartDate && formCouponEndDate && formCouponStartDate > formCouponEndDate) {
      showToast('Lỗi: Ngày kết thúc không thể trước ngày bắt đầu!');
      return;
    }

    HomerAPI.saveCoupon({
      code: formCouponCode.trim().toUpperCase(),
      discount: parseInt(formCouponDiscount) || 10,
      minPrice: parseInt(formCouponMinPrice) || 0,
      maxDiscount: parseInt(formCouponMaxDiscount) || 0,
      limit: formCouponLimit ? parseInt(formCouponLimit) : null,
      startDate: formCouponStartDate || null,
      endDate: formCouponEndDate || null
    });

    setFormCouponCode('');
    setEditingCouponCode(null);
    setShowCouponForm(false);
    loadAllData();
    showToast('Đã lưu mã giảm giá thành công!');
  };

  const handleCouponDelete = (code) => {
    if (!confirm(`Bạn có chắc muốn xóa mã giảm giá ${code}?`)) return;
    HomerAPI.deleteCoupon(code);
    loadAllData();
    showToast('Xóa mã giảm giá thành công!');
  };

  const getCouponUsageCount = (code) => {
    return bookings.filter(b => 
      b.discountCode === code && 
      b.status !== 'Đã hủy' && 
      b.status !== 'Yêu cầu hủy đã duyệt'
    ).length;
  };

  // --- REVIEWS VIOLATIONS ---
  const handleToggleReviewViolation = (revId) => {
    HomerAPI.toggleReviewViolation(revId);
    loadAllData();
    showToast('Đã thay đổi trạng thái vi phạm đánh giá!');
  };

  // --- MAINTENANCE CALENDAR PICKER ---
  const isDateMaintUnavailable = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    // Check if dates conflict with active bookings
    const dayTime = date.getTime();
    const hasBooking = bookings.some(b => {
      if (String(b.roomId) !== String(maintRoom?.id)) return false;
      if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
      const bStart = new Date(b.checkIn || b.checkin);
      const bEnd = new Date(b.checkOut || b.checkout);
      bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
      return (dayTime >= bStart.getTime() && dayTime < bEnd.getTime());
    });
    if (hasBooking) return true;

    // Check if already in maintenance
    const parseYYYYMMDD = (str) => {
      const parts = str.split('-');
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      d.setHours(0,0,0,0); return d;
    };
    const isAlreadyMaint = (maintRoom?.maintenanceDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
    });
    if (isAlreadyMaint) return true;

    return false;
  };

  const isCalendarMaintDisabled = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    if (maintCheckIn && date.getTime() === maintCheckIn.getTime()) {
      return false; // Always allow clicking current check-in to deselect
    }
    if (maintCheckOut && date.getTime() === maintCheckOut.getTime()) {
      return false; // Always allow clicking current check-out to deselect
    }

    const isUnavailable = isDateMaintUnavailable(date);

    if (!maintCheckIn && !maintCheckOut) {
      return isUnavailable;
    }

    if (maintCheckIn && !maintCheckOut) {
      if (date < maintCheckIn) return isUnavailable;
      let temp = new Date(maintCheckIn);
      while (temp < date) {
        if (isDateMaintUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (!maintCheckIn && maintCheckOut) {
      if (date > maintCheckOut) return isUnavailable;
      let temp = new Date(date);
      while (temp < maintCheckOut) {
        if (isDateMaintUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (maintCheckIn && maintCheckOut) {
      return isUnavailable;
    }

    return false;
  };

  const handleMaintDayClick = (day) => {
    // 1. If clicking check-in or check-out day, deselect both
    if ((maintCheckIn && day.getTime() === maintCheckIn.getTime()) || (maintCheckOut && day.getTime() === maintCheckOut.getTime())) {
      setMaintCheckIn(null);
      setMaintCheckOut(null);
      return;
    }

    if (isCalendarMaintDisabled(day)) return;

    if (!maintCheckIn && !maintCheckOut) {
      setMaintCheckIn(day);
    } else if (maintCheckIn && !maintCheckOut) {
      if (day > maintCheckIn) {
        setMaintCheckOut(day);
      } else {
        setMaintCheckIn(day);
      }
    } else if (!maintCheckIn && maintCheckOut) {
      if (day < maintCheckOut) {
        setMaintCheckIn(day);
      } else {
        setMaintCheckIn(maintCheckOut);
        setMaintCheckOut(day);
      }
    } else if (maintCheckIn && maintCheckOut) {
      setMaintCheckIn(day);
      setMaintCheckOut(null);
    }
  };

  const getMaintCalendarDays = () => {
    const year = maintCalMonth.getFullYear();
    const month = maintCalMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < offset; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(new Date(year, month, i));
    return days;
  };

  const saveMaintenanceSchedule = () => {
    if (!maintCheckIn || !maintCheckOut) {
      alert('Vui lòng chọn ngày nhận và trả phòng bảo trì!');
      return;
    }
    if (!maintNote.trim()) {
      alert('Vui lòng nhập lý do bảo trì phòng!');
      return;
    }

    const formatDateStr = (d) => {
      const offset = d.getTimezoneOffset();
      const local = new Date(d.getTime() - (offset * 60 * 1000));
      return local.toISOString().substring(0, 10);
    };

    const newMaint = {
      start: formatDateStr(maintCheckIn),
      end: formatDateStr(maintCheckOut),
      note: maintNote.trim()
    };

    const roomIndex = rooms.findIndex(r => r.id === maintRoom.id);
    if (roomIndex > -1) {
      const updatedRoom = { ...rooms[roomIndex] };
      if (!updatedRoom.maintenanceDates) updatedRoom.maintenanceDates = [];
      updatedRoom.maintenanceDates.push(newMaint);
      HomerAPI.saveRoom(updatedRoom);
      
      setMaintRoom(updatedRoom);
      setMaintCheckIn(null);
      setMaintCheckOut(null);
      setMaintNote('');
      loadAllData();
      showToast('Đã lưu lịch bảo trì phòng thành công!');
    }
  };

  const deleteMaintenanceSchedule = (startStr) => {
    const roomIndex = rooms.findIndex(r => r.id === maintRoom.id);
    if (roomIndex > -1) {
      const updatedRoom = { ...rooms[roomIndex] };
      updatedRoom.maintenanceDates = updatedRoom.maintenanceDates.filter(m => m.start !== startStr);
      HomerAPI.saveRoom(updatedRoom);

      setMaintRoom(updatedRoom);
      loadAllData();
      showToast('Đã gỡ bỏ lịch bảo trì phòng thành công!');
    }
  };

  // --- ONSITE BOOKING ---
  const isDateObsUnavailable = (date) => {
    if (!obsRoomId) return true;
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    const dayTime = date.getTime();

    // Check bookings
    const isBooked = bookings.some(b => {
      if (String(b.roomId) !== String(obsRoomId)) return false;
      if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
      const bStart = new Date(b.checkIn || b.checkin);
      const bEnd = new Date(b.checkOut || b.checkout);
      bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
      return (dayTime >= bStart.getTime() && dayTime < bEnd.getTime());
    });
    if (isBooked) return true;

    // Check static booked and maintenance
    const targetRoom = rooms.find(r => String(r.id) === String(obsRoomId));
    if (!targetRoom) return true;

    const parseYYYYMMDD = (str) => {
      const parts = str.split('-');
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      d.setHours(0,0,0,0);
      return d;
    };

    const isStaticBooked = (targetRoom.bookedDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
    });
    if (isStaticBooked) return true;

    const isMaint = (targetRoom.maintenanceDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime()); // Maintenance end day is free for checkout
    });
    if (isMaint) return true;

    return false;
  };

  const isCalendarObsDisabled = (date) => {
    const today = new Date(); today.setHours(0,0,0,0);
    if (date < today) return true;

    if (obsCheckIn && date.getTime() === obsCheckIn.getTime()) {
      return false; // Always allow clicking current check-in to deselect
    }
    if (obsCheckOut && date.getTime() === obsCheckOut.getTime()) {
      return false; // Always allow clicking current check-out to deselect
    }

    const isUnavailable = isDateObsUnavailable(date);

    if (!obsCheckIn && !obsCheckOut) {
      return isUnavailable;
    }

    if (obsCheckIn && !obsCheckOut) {
      if (date < obsCheckIn) return isUnavailable;
      let temp = new Date(obsCheckIn);
      while (temp < date) {
        if (isDateObsUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (!obsCheckIn && obsCheckOut) {
      if (date > obsCheckOut) return isUnavailable;
      let temp = new Date(date);
      while (temp < obsCheckOut) {
        if (isDateObsUnavailable(temp)) return true;
        temp.setDate(temp.getDate() + 1);
      }
      return false;
    }

    if (obsCheckIn && obsCheckOut) {
      return isUnavailable;
    }

    return false;
  };

  const handleObsDayClick = (day) => {
    // 1. If clicking check-in or check-out day, deselect both
    if ((obsCheckIn && day.getTime() === obsCheckIn.getTime()) || (obsCheckOut && day.getTime() === obsCheckOut.getTime())) {
      setObsCheckIn(null);
      setObsCheckOut(null);
      return;
    }

    if (isCalendarObsDisabled(day)) return;

    if (!obsCheckIn && !obsCheckOut) {
      setObsCheckIn(day);
    } else if (obsCheckIn && !obsCheckOut) {
      if (day > obsCheckIn) {
        setObsCheckOut(day);
      } else {
        setObsCheckIn(day);
      }
    } else if (!obsCheckIn && obsCheckOut) {
      if (day < obsCheckOut) {
        setObsCheckIn(day);
      } else {
        setObsCheckIn(obsCheckOut);
        setObsCheckOut(day);
      }
    } else if (obsCheckIn && obsCheckOut) {
      setObsCheckIn(day);
      setObsCheckOut(null);
    }
  };

  const getObsCalendarDays = () => {
    const year = obsCalMonth.getFullYear();
    const month = obsCalMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < offset; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(new Date(year, month, i));
    return days;
  };

  const handleOnsiteBookingSubmit = (e) => {
    e.preventDefault();
    if (!obsRoomId) {
      alert('Vui lòng chọn phòng cần đặt!');
      return;
    }
    if (!obsCheckIn || !obsCheckOut) {
      alert('Vui lòng chọn ngày nhận và trả phòng!');
      return;
    }
    if (!obsCustName.trim() || !obsCustPhone.trim()) {
      alert('Vui lòng nhập tên khách và số điện thoại!');
      return;
    }
    if (!obsEmailExists && !obsPassword.trim()) {
      alert('Vui lòng nhập mật khẩu để tạo tài khoản cho khách!');
      return;
    }

    const targetRoom = rooms.find(r => String(r.id) === String(obsRoomId));
    const nights = Math.max(1, Math.round((obsCheckOut.getTime() - obsCheckIn.getTime()) / (1000 * 60 * 60 * 24)));
    const basePrice = nights * targetRoom.price;
    const serviceFee = Math.round(basePrice * 0.08);
    const rawTotal = basePrice + serviceFee;

    // Apply coupon discount
    let discountAmount = 0;
    let discountCode = '';
    if (obsSelectedCoupon) {
      const coupon = coupons.find(c => c.code === obsSelectedCoupon);
      if (coupon && rawTotal >= coupon.minPrice) {
        discountAmount = Math.min(Math.round(rawTotal * coupon.discount / 100), coupon.maxDiscount || Infinity);
        discountCode = coupon.code;
      }
    }
    const total = rawTotal - discountAmount;
    const depositAmt = Math.round(total * obsDepositPercent / 100);

    const formatDateStr = (d) => {
      const offset = d.getTimezoneOffset();
      const local = new Date(d.getTime() - (offset * 60 * 1000));
      return local.toISOString().substring(0, 10);
    };

    const emailTrimmed = obsCustEmail.trim();

    // Create account if not exists
    if (!obsEmailExists && obsPassword.trim()) {
      const users = JSON.parse(localStorage.getItem('homer_users') || '[]');
      users.push({
        email: emailTrimmed,
        password: obsPassword.trim(),
        name: obsCustName.trim(),
        role: 'user'
      });
      localStorage.setItem('homer_users', JSON.stringify(users));
    }

    const newBooking = {
      code: 'HM-ONS-' + Math.floor(10000 + Math.random() * 90000),
      roomId: targetRoom.id,
      roomName: targetRoom.name,
      roomImage: targetRoom.image,
      checkIn: formatDateStr(obsCheckIn),
      checkOut: formatDateStr(obsCheckOut),
      nights: nights,
      basePrice: basePrice,
      serviceFee: serviceFee,
      discountCode: discountCode,
      discountAmount: discountAmount,
      totalPrice: total,
      depositPaid: depositAmt,
      depositPercent: obsDepositPercent,
      isFullyPaid: obsDepositPercent === 100,
      customerName: obsCustName.trim(),
      customerPhone: obsCustPhone.trim(),
      customerEmail: emailTrimmed,
      customerNation: obsCustNation.trim(),
      arrivalTime: '14:00',
      specialRequest: 'Đặt phòng tại chỗ (Manager)',
      paymentMethod: obsPayMethod,
      paymentStatus: obsDepositPercent === 100 ? 'Đã thanh toán' : `Đã cọc ${obsDepositPercent}%`,
      status: 'Đã xác nhận',
      createdAt: new Date().toISOString()
    };

    HomerAPI.createBooking(newBooking, emailTrimmed);

    // Reset
    setObsCustName('');
    setObsCustPhone('');
    setObsCustEmail('guest@homer.com');
    setObsPassword('');
    setObsEmailExists(false);
    setObsDepositPercent(100);
    setObsDepositInput('');
    setObsSelectedCoupon('');
    setObsCheckIn(null);
    setObsCheckOut(null);
    loadAllData();
    showToast('Tạo đơn đặt phòng tại chỗ thành công!');
  };

  return (
    <div className="pt-[76px] h-screen overflow-hidden flex flex-col text-left">
      <div className="flex-grow flex overflow-hidden">
        
        {/* Left Sidebar */}
        <div className="w-64 border-r border-outline-variant/30 bg-surface-container-lowest flex flex-col shrink-0">
          <div className="p-6 border-b border-outline-variant/30 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[32px]">admin_panel_settings</span>
            <div>
              <h3 className="font-extrabold text-sm text-on-surface leading-tight">Homer Complex</h3>
              <p className="text-[9px] text-on-surface-variant/70 font-bold uppercase tracking-wider mt-0.5">Trang Quản lý</p>
            </div>
          </div>
          
          {/* Tab selectors */}
          <div className="flex-grow py-4 flex flex-col gap-1 overflow-y-auto font-bold text-xs select-none">
            {[
              { id: 'rooms', label: 'Quản lý phòng', icon: 'hotel' },
              { id: 'types', label: 'Quản lý loại phòng', icon: 'category' },
              { id: 'approvals', label: 'Duyệt đơn đặt phòng', icon: 'gavel' },
              { id: 'onsite_booking', label: 'Đặt phòng tại chỗ', icon: 'add_task' },
              { id: 'coupons', label: 'Quản lý mã giảm giá', icon: 'sell' },
              { id: 'reviews', label: 'Quản lý đánh giá', icon: 'reviews' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setShowRoomForm(false); }}
                className={`flex items-center gap-3 px-6 py-3.5 hover:bg-surface-container-low/50 hover:text-on-surface transition-all border-l-4 border-transparent text-left ${
                  activeTab === tab.id 
                    ? 'bg-primary/5 text-primary border-primary font-black' 
                    : 'text-on-surface-variant/70'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Workspace Area */}
        <div className="flex-grow flex flex-col overflow-hidden bg-surface/30">
          <div className="px-8 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-lowest shrink-0">
            <h2 className="font-extrabold text-lg text-on-surface">
              {activeTab === 'rooms' && 'Quản lý phòng căn hộ'}
              {activeTab === 'types' && 'Quản lý loại phòng'}
              {activeTab === 'approvals' && 'Phê duyệt đơn đặt phòng'}
              {activeTab === 'onsite_booking' && 'Tạo đơn đặt phòng nhanh tại chỗ'}
              {activeTab === 'coupons' && 'Cấu hình mã giảm giá'}
              {activeTab === 'reviews' && 'Quản lý kiểm duyệt đánh giá'}
            </h2>
            
            {/* Header buttons depending on tab */}
            <div>
              {activeTab === 'rooms' && !showRoomForm && (
                <button onClick={openAddRoom} className="bg-primary text-on-primary px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm shadow-primary/20">
                  <span className="material-symbols-outlined text-sm font-bold">add</span>Thêm phòng mới
                </button>
              )}
              {activeTab === 'types' && !showTypeForm && (
                <button onClick={openAddType} className="bg-primary text-on-primary px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm shadow-primary/20">
                  <span className="material-symbols-outlined text-sm font-bold">add</span>Thêm loại phòng
                </button>
              )}
              {activeTab === 'coupons' && !showCouponForm && (
                <button onClick={handleOpenAddCoupon} className="bg-primary text-on-primary px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm shadow-primary/20">
                  <span className="material-symbols-outlined text-sm font-bold">add</span>Thêm mã mới
                </button>
              )}
            </div>
          </div>

          {/* Toast Container */}
          {toastMessage && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[200] pointer-events-auto opacity-100 transition-all duration-300">
              <div className="flex items-center gap-3 bg-[#0b1c30] text-white px-5 py-3 rounded-full shadow-2xl text-xs font-semibold">
                <span className="material-symbols-outlined text-sm text-green-400">check_circle</span>
                <span>{toastMessage}</span>
              </div>
            </div>
          )}

          {/* Content Area */}
          <div className="flex-grow p-8 overflow-y-auto">

            {/* TAB: ROOMS */}
            {activeTab === 'rooms' && (
              <div className="space-y-6">
                {!showRoomForm ? (
                  <>
                    {/* Filter bar */}
                    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm max-w-sm">
                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant">search</span>
                      <input 
                        type="text" 
                        placeholder="Tìm tên phòng..." 
                        value={roomSearch}
                        onChange={(e) => setRoomSearch(e.target.value)}
                        className="w-full border-0 p-0 text-xs bg-transparent focus:ring-0 focus:outline-none"
                      />
                    </div>

                    {/* Rooms Table */}
                    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                              <th className="p-4">Hình ảnh</th>
                              <th className="p-4">Tên phòng</th>
                              <th className="p-4">Đơn giá / Đêm</th>
                              <th className="p-4">Tầng / Diện tích</th>
                              <th className="p-4">Khách tối đa</th>
                              <th className="p-4 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rooms.filter(r => r.name.toLowerCase().includes(roomSearch.toLowerCase())).map(room => (
                              <tr key={room.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                                <td className="p-4">
                                  <div className="w-16 h-12 rounded-xl overflow-hidden border border-outline-variant/20">
                                    <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
                                  </div>
                                </td>
                                <td className="p-4 font-bold text-on-surface">{room.name}</td>
                                <td className="p-4 font-bold text-primary">{room.price.toLocaleString('vi-VN')}đ</td>
                                <td className="p-4">Tầng {room.floor} • {room.area}m²</td>
                                <td className="p-4">{room.maxGuests} người</td>
                                <td className="p-4 text-right">
                                  <div className="flex justify-end gap-2">
                                    <button 
                                      onClick={() => {
                                        setMaintRoom(room);
                                        setMaintCheckIn(null);
                                        setMaintCheckOut(null);
                                        setMaintNote('');
                                        setShowMaintModal(true);
                                      }}
                                      className="p-2 border border-outline-variant hover:border-amber-600 hover:text-amber-600 rounded-xl transition-all inline-flex items-center justify-center bg-surface-container-lowest shadow-sm"
                                      title="Thiết lập bảo trì"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">build_circle</span>
                                    </button>
                                    <button 
                                      onClick={() => openEditRoom(room)}
                                      className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all inline-flex items-center justify-center bg-surface-container-lowest shadow-sm"
                                      title="Chỉnh sửa phòng"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">edit</span>
                                    </button>
                                    <button 
                                      onClick={() => handleRoomDelete(room.id)}
                                      className="p-2 border border-error-container text-error hover:bg-error-container/20 rounded-xl transition-all inline-flex items-center justify-center bg-surface-container-lowest shadow-sm"
                                      title="Xóa phòng"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">delete</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  // Room Add/Edit Form
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-2xl mx-auto text-xs animate-scaleUp">
                    <h3 className="font-extrabold text-sm text-on-surface mb-6 uppercase tracking-wider border-b border-outline-variant/20 pb-3 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">{editingRoomId ? 'edit' : 'add'}</span>
                      {editingRoomId ? `Chỉnh sửa: ${formRoomName}` : 'Tạo căn hộ dịch vụ mới'}
                    </h3>

                    <form onSubmit={handleRoomSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Tên căn hộ *</label>
                          <input type="text" value={formRoomName} onChange={(e) => setFormRoomName(e.target.value)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" placeholder="Ví dụ: Căn Studio 101" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Giá phòng / Đêm *</label>
                          <input type="number" value={formRoomPrice} onChange={(e) => setFormRoomPrice(parseInt(e.target.value) || 0)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Số khách tối đa *</label>
                          <input type="number" value={formRoomMaxGuests} onChange={(e) => setFormRoomMaxGuests(parseInt(e.target.value) || 2)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Diện tích (m²)</label>
                          <input type="number" value={formRoomArea} onChange={(e) => setFormRoomArea(parseInt(e.target.value) || 0)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Số tầng của căn</label>
                          <input type="number" value={formRoomFloor} onChange={(e) => setFormRoomFloor(parseInt(e.target.value) || 1)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1.5">
                            <label className="font-semibold text-on-surface-variant">P.Ngủ</label>
                            <input type="number" value={formRoomBedrooms} onChange={(e) => setFormRoomBedrooms(parseInt(e.target.value) || 1)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="font-semibold text-on-surface-variant">P.Tắm</label>
                            <input type="number" value={formRoomBathrooms} onChange={(e) => setFormRoomBathrooms(parseInt(e.target.value) || 1)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                          </div>
                        </div>
                      </div>

                      {/* Category select dropdown (moved above images) */}
                      <div className="flex flex-col gap-1.5 text-left">
                        <label className="font-semibold text-on-surface-variant">Danh mục lọc *</label>
                        <select 
                          value={formRoomCategories[0] || 'studio'} 
                          onChange={(e) => setFormRoomCategories([e.target.value])} 
                          className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none font-medium"
                        >
                          {HomerAPI.getRoomTypes().map(type => (
                            <option key={type.name} value={mapTypeNameToId(type.name)}>{type.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Unified Image uploader */}
                      <div className="bg-surface-container-low/40 border border-outline-variant/30 rounded-2xl p-4 space-y-3">
                        <span className="font-bold text-[11px] text-on-surface uppercase tracking-wider block border-b border-outline-variant/10 pb-2">Hình ảnh căn hộ</span>
                        <div className="flex flex-col gap-2 text-left">
                          <label className="font-semibold text-on-surface-variant text-[11px]">Tải lên hình ảnh (Chọn 1 hoặc nhiều ảnh) *</label>
                          <input 
                            type="file" 
                            multiple 
                            accept="image/*" 
                            onChange={handleRoomImagesChange} 
                            className="block w-full text-[11px] text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-[11px] file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" 
                          />
                          
                          {[formRoomImage, ...formRoomExtraImages].filter(Boolean).length > 0 && (
                            <div className="flex gap-2.5 flex-wrap mt-2">
                              {[formRoomImage, ...formRoomExtraImages].filter(Boolean).map((img, i) => (
                                <div key={i} className="relative group w-20 h-14 border border-outline-variant/30 rounded-xl overflow-hidden animate-scaleUp">
                                  <img src={img} alt={`Preview ${i}`} className="w-full h-full object-cover" />
                                  {i === 0 ? (
                                    <div className="absolute top-1 left-1 bg-primary text-on-primary text-[7px] px-1 py-0.5 rounded font-black select-none uppercase tracking-wider scale-90 origin-top-left">
                                      Ảnh chính
                                    </div>
                                  ) : null}
                                  <button 
                                    type="button" 
                                    onClick={() => handleRemoveImage(i)} 
                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-bold transition-opacity"
                                  >
                                    Xóa
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Mô tả chi tiết căn hộ *</label>
                        <textarea rows="3" value={formRoomDescription} onChange={(e) => setFormRoomDescription(e.target.value)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" placeholder="Hãy viết mô tả đặc trưng..." />
                      </div>

                      {/* Checkboxes: Amenities */}
                      <div className="flex flex-col gap-2 border-t border-outline-variant/20 pt-3">
                        <span className="font-bold text-on-surface">Tiện nghi có sẵn</span>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { key: 'wifi', label: 'Wifi' },
                            { key: 'ac', label: 'Điều hòa' },
                            { key: 'kitchen', label: 'Nhà bếp' },
                            { key: 'pool', label: 'Bể bơi' },
                            { key: 'gym', label: 'Phòng Gym' },
                            { key: 'parking', label: 'Bãi đỗ xe' }
                          ].map(am => (
                            <label key={am.key} className="flex items-center gap-2 cursor-pointer select-none">
                              <input type="checkbox" checked={formRoomAmenities.includes(am.key)} onChange={() => handleAmenitiesCheckbox(am.key)} className="rounded text-primary focus:ring-primary border-outline-variant w-4 h-4" />
                              <span>{am.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/20">
                        <button type="button" onClick={() => setShowRoomForm(false)} className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all font-bold">Hủy bỏ</button>
                        <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-90 transition-opacity font-bold shadow-sm shadow-primary/20">Lưu phòng</button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* TAB: TYPES */}
            {activeTab === 'types' && (
              <div className="space-y-6 text-xs">
                {showTypeForm && (
                  <div ref={typeFormRef} className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm max-w-sm mx-auto animate-scaleUp">
                    <h3 className="font-bold text-sm text-on-surface border-b border-outline-variant/10 pb-2 mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-base">{editingTypeIdx !== null ? 'edit' : 'add'}</span>
                      {editingTypeIdx !== null ? 'Chỉnh sửa loại phòng' : 'Thêm loại phòng mới'}
                    </h3>
                    <form onSubmit={handleTypeSubmit} className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Tên loại phòng *</label>
                        <input type="text" value={formTypeName} onChange={(e) => setFormTypeName(e.target.value)} required placeholder="Ví dụ: View Biển" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                      </div>
                       <div className="flex flex-col gap-1.5 text-left">
                        <label className="font-semibold text-on-surface-variant">Chọn biểu tượng hiển thị *</label>
                        <div className="grid grid-cols-4 gap-2 border border-outline-variant/30 rounded-2xl p-3 bg-surface-container-low/20">
                          {[
                            { key: 'hotel', label: 'Khách sạn' },
                            { key: 'apartment', label: 'Căn hộ' },
                            { key: 'domain', label: 'Tòa nhà' },
                            { key: 'pool', label: 'Hồ bơi' },
                            { key: 'yard', label: 'Sân vườn' },
                            { key: 'family_restroom', label: 'Gia đình' },
                            { key: 'beach_access', label: 'Bãi biển' },
                            { key: 'villa', label: 'Biệt thự' },
                            { key: 'home', label: 'Nhà riêng' },
                            { key: 'nature_people', label: 'Sinh thái' },
                            { key: 'key', label: 'Bảo mật' },
                            { key: 'deck', label: 'Ban công' }
                          ].map(ic => (
                            <button
                              key={ic.key}
                              type="button"
                              onClick={() => setFormTypeIcon(ic.key)}
                              className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${
                                formTypeIcon === ic.key
                                  ? 'border-primary bg-primary/10 text-primary font-bold shadow-sm'
                                  : 'border-outline-variant/30 hover:border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                              }`}
                            >
                              <span className="material-symbols-outlined text-lg mb-1">{ic.key}</span>
                              <span className="text-[9px] truncate max-w-full text-center leading-none">{ic.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end pt-3">
                        <button type="button" onClick={() => { setShowTypeForm(false); setEditingTypeIdx(null); }} className="px-4 py-2 border rounded-xl hover:bg-surface-container">Hủy</button>
                        <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded-xl font-bold">
                          {editingTypeIdx !== null ? 'Lưu thay đổi' : 'Thêm mới'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                        <th className="p-4">Biểu tượng</th>
                        <th className="p-4">Tên loại phòng</th>
                        <th className="p-4 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roomTypes.map((t, i) => (
                        <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                          <td className="p-4">
                            <span className="material-symbols-outlined text-primary">{t.icon}</span>
                          </td>
                          <td className="p-4 font-bold text-on-surface">{t.name}</td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => openEditType(t, i)}
                                className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all inline-flex items-center justify-center bg-surface-container-lowest"
                                title="Chỉnh sửa"
                              >
                                <span className="material-symbols-outlined text-[16px]">edit</span>
                              </button>
                              <button
                                onClick={() => handleTypeDelete(t.name)}
                                className="p-2 border border-error text-error hover:bg-error-container/20 rounded-xl inline-flex items-center justify-center"
                                title="Xóa"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: APPROVALS */}
            {activeTab === 'approvals' && (
              <div className="space-y-6 text-xs">
                {/* Search & Filter Bar */}
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {/* Search Field */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant text-[11px]">Tìm kiếm thông tin</label>
                      <div className="relative flex items-center">
                        <span className="material-symbols-outlined text-[16px] text-on-surface-variant/70 absolute left-3">search</span>
                        <input
                          type="text"
                          placeholder="Tên, SĐT, mã đơn..."
                          value={approvalSearch}
                          onChange={(e) => setApprovalSearch(e.target.value)}
                          className="w-full rounded-xl border border-outline-variant/30 bg-transparent pl-8 pr-3 py-2 text-xs focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    {/* Status Combobox */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant text-[11px]">Trạng thái</label>
                      <select
                        value={approvalFilter}
                        onChange={(e) => setApprovalFilter(e.target.value)}
                        className="rounded-xl border border-outline-variant/30 bg-transparent py-2 px-3 text-xs focus:border-primary focus:ring-1 focus:ring-primary font-bold text-on-surface"
                      >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="Chờ xác nhận">Chờ xác nhận</option>
                        <option value="Đã xác nhận">Đã xác nhận</option>
                        <option value="Đang yêu cầu hủy đơn">Yêu cầu hủy</option>
                        <option value="Đã hủy">Đã hủy / Từ chối</option>
                      </select>
                    </div>

                    {/* Check In Date */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant text-[11px]">Từ ngày nhận (Check-in)</label>
                      <input
                        type="date"
                        value={approvalCheckIn}
                        onChange={(e) => setApprovalCheckIn(e.target.value)}
                        className="rounded-xl border border-outline-variant/30 bg-transparent py-1.5 px-3 text-xs focus:border-primary focus:ring-1 focus:ring-primary font-bold text-on-surface"
                      />
                    </div>

                    {/* Check Out Date */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant text-[11px]">Đến ngày trả (Check-out)</label>
                      <input
                        type="date"
                        value={approvalCheckOut}
                        onChange={(e) => setApprovalCheckOut(e.target.value)}
                        className="rounded-xl border border-outline-variant/30 bg-transparent py-1.5 px-3 text-xs focus:border-primary focus:ring-1 focus:ring-primary font-bold text-on-surface"
                      />
                    </div>
                  </div>

                  {(approvalSearch || approvalFilter !== 'all' || approvalCheckIn || approvalCheckOut) && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => {
                          setApprovalSearch('');
                          setApprovalFilter('all');
                          setApprovalCheckIn('');
                          setApprovalCheckOut('');
                        }}
                        className="text-primary hover:underline font-bold text-[11px] flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-xs">restart_alt</span>
                        Xóa tất cả bộ lọc
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                          <th className="p-4">Mã đơn</th>
                          <th className="p-4">Khách hàng</th>
                          <th className="p-4">Căn hộ</th>
                          <th className="p-4">Lịch trình</th>
                          <th className="p-4">Hóa đơn cọc</th>
                          <th className="p-4">Trạng thái</th>
                          <th className="p-4 text-right">Duyệt nhanh</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings
                          .filter(b => {
                            // 1. Status Filter
                            const matchesStatus = approvalFilter === 'all' || 
                              b.status === approvalFilter || 
                              (approvalFilter === 'Đã hủy' && (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt'));

                            // 2. Search query (matches Code, Name, Phone, Email, Room Name)
                            const query = approvalSearch.toLowerCase().trim();
                            const matchesSearch = !query || 
                              (b.code || '').toLowerCase().includes(query) ||
                              (b.customerName || '').toLowerCase().includes(query) ||
                              (b.customerPhone || '').toLowerCase().includes(query) ||
                              (b.customerEmail || '').toLowerCase().includes(query) ||
                              (b.roomName || '').toLowerCase().includes(query);

                            // 3. Check-In Date filter
                            const matchesCheckIn = !approvalCheckIn || b.checkIn >= approvalCheckIn;

                            // 4. Check-Out Date filter
                            const matchesCheckOut = !approvalCheckOut || b.checkOut <= approvalCheckOut;

                            return matchesStatus && matchesSearch && matchesCheckIn && matchesCheckOut;
                          })
                          .map((b, idx) => (
                            <tr key={idx} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                              <td className="p-4 font-bold text-primary">{b.code}</td>
                              <td className="p-4">
                                <div className="font-bold text-on-surface">{b.customerName}</div>
                                <div className="text-[10px] text-on-surface-variant/70 mt-0.5">{b.customerPhone}</div>
                              </td>
                              <td className="p-4 font-bold text-on-surface">{b.roomName}</td>
                              <td className="p-4">
                                <div>{formatDateDMY(b.checkIn)} đến {formatDateDMY(b.checkOut)}</div>
                                <div className="text-[10px] text-on-surface-variant/70 mt-0.5">Thời gian: {b.nights} đêm</div>
                              </td>
                              <td className="p-4">
                                <div className="font-bold text-on-surface">{b.totalPrice.toLocaleString('vi-VN')}đ</div>
                                <div className="text-[10px] text-primary font-bold mt-0.5">Cọc: {b.depositPaid.toLocaleString('vi-VN')}đ ({b.depositPercent}%)</div>
                              </td>
                              <td className="p-4">
                                {b.status === 'Chờ xác nhận' && <span className="whitespace-nowrap inline-block text-blue-700 bg-blue-100 border border-blue-200 rounded-full px-2.5 py-0.5 font-bold text-[10px]">Chờ duyệt</span>}
                                {b.status === 'Đã xác nhận' && <span className="whitespace-nowrap inline-block text-green-700 bg-green-100 border border-green-200 rounded-full px-2.5 py-0.5 font-bold text-[10px]">Đã duyệt</span>}
                                {b.status === 'Đang yêu cầu hủy đơn' && (
                                  <div className="space-y-1">
                                    <span className="whitespace-nowrap inline-block text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2.5 py-0.5 font-bold text-[10px]">Yêu cầu hủy</span>
                                    <span className="text-[10px] text-red-700 font-bold block whitespace-nowrap">{b.refundInfo}</span>
                                  </div>
                                )}
                                {b.status === 'Đã hủy' && (
                                  <div className="space-y-1">
                                    <span className="whitespace-nowrap inline-block text-on-surface-variant/50 bg-surface-container border border-outline-variant/20 rounded-full px-2.5 py-0.5 font-bold text-[10px]">Từ chối</span>
                                    {b.refundInfo && <span className="text-[9px] text-on-surface-variant/70 font-semibold block leading-tight max-w-[150px]">{b.refundInfo}</span>}
                                  </div>
                                )}
                                {b.status === 'Yêu cầu hủy đã duyệt' && (
                                  <div className="space-y-1">
                                    <span className="whitespace-nowrap inline-block text-red-700 bg-red-100 border border-red-200 rounded-full px-2.5 py-0.5 font-bold text-[10px]">Đã hủy đơn</span>
                                    {b.refundInfo && <span className="text-[9px] text-red-800 font-semibold block leading-tight max-w-[150px]">{b.refundInfo}</span>}
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex justify-end gap-1.5">
                                  {/* Edit button — always visible for non-cancelled */}
                                  {b.status !== 'Đã hủy' && b.status !== 'Yêu cầu hủy đã duyệt' && (
                                    <button
                                      onClick={() => openEditBooking(b)}
                                      className="p-1.5 border border-outline-variant hover:border-primary hover:text-primary rounded-lg transition-all inline-flex items-center justify-center bg-surface-container-lowest"
                                      title="Sửa đơn"
                                    >
                                      <span className="material-symbols-outlined text-[15px]">edit</span>
                                    </button>
                                  )}
                                  {b.status === 'Chờ xác nhận' && (
                                    <>
                                      <button onClick={() => handleApproveBooking(b.userEmail, b.userBookingIndex)} className="px-3 py-1.5 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors">Duyệt</button>
                                      <button onClick={() => handleRejectBooking(b)} className="px-3 py-1.5 bg-error text-white font-bold rounded-lg hover:bg-error-container transition-colors">Hủy</button>
                                    </>
                                  )}
                                  {b.status === 'Đã xác nhận' && (
                                    <button 
                                      onClick={() => handleCancelApprovedBooking(b)} 
                                      className="px-3 py-1.5 bg-error text-white font-bold rounded-lg hover:bg-error-container transition-colors"
                                    >
                                      Hủy & Hoàn tiền
                                    </button>
                                  )}
                                  {b.status === 'Đang yêu cầu hủy đơn' && (
                                    <button onClick={() => handleApproveCancel(b)} className="px-3 py-1.5 bg-primary text-white font-bold rounded-lg hover:opacity-90 transition-opacity">Duyệt hủy</button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* EDIT BOOKING MODAL */}
            {showEditBookingModal && editingBooking && (() => {
              const room = rooms.find(r => String(r.id) === String(editingBooking.roomId));
              const nights = (ebCheckIn && ebCheckOut) ? Math.max(1, Math.round((ebCheckOut - ebCheckIn) / 86400000)) : 0;
              const basePrice = nights * (room?.price || 0);
              const serviceFee = Math.round(basePrice * 0.08);
              const rawTotal = basePrice + serviceFee;

              // Apply coupon (new or existing)
              let discountAmount = 0;
              if (ebSelectedCoupon) {
                const coupon = coupons.find(c => c.code === ebSelectedCoupon);
                if (coupon && rawTotal >= coupon.minPrice) {
                  discountAmount = Math.min(Math.round(rawTotal * coupon.discount / 100), coupon.maxDiscount || Infinity);
                }
              }
              const total = rawTotal - discountAmount;

              // Giữ nguyên số tiền đã cọc ban đầu
              const originalDepositPaid = editingBooking.depositPaid || 0;
              // Số tiền còn lại cần trả thêm
              const remainingToPay = Math.max(0, total - originalDepositPaid);
              // Nếu tổng mới ít hơn cọc cũ → hoàn tiền
              const refundAmount = Math.max(0, originalDepositPaid - total);

              return (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                  <div className="bg-surface rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
                    {/* Header */}
                    <div className="flex items-center justify-between p-5 border-b border-outline-variant/20 sticky top-0 bg-surface z-10">
                      <div>
                        <h3 className="font-extrabold text-sm text-on-surface flex items-center gap-2">
                          <span className="material-symbols-outlined text-primary">edit_note</span>
                          Sửa đơn đặt phòng
                        </h3>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          Mã đơn: <strong className="text-primary">{editingBooking.code}</strong> — {editingBooking.roomName}
                        </p>
                      </div>
                      <button onClick={() => setShowEditBookingModal(false)} className="p-2 rounded-xl hover:bg-surface-container transition-colors">
                        <span className="material-symbols-outlined text-on-surface-variant">close</span>
                      </button>
                    </div>

                    <div className="p-5 space-y-5 text-xs">
                      {/* Calendar */}
                      <div className="bg-surface-container-low/40 border border-outline-variant/20 rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-bold text-on-surface text-[11px] uppercase tracking-wide">Chọn lại ngày</span>
                          <span className="text-[10px] text-primary bg-primary/10 border border-primary/20 rounded px-2 py-0.5">
                            {ebCheckIn && ebCheckOut
                              ? `${ebCheckIn.toLocaleDateString('vi-VN')} → ${ebCheckOut.toLocaleDateString('vi-VN')} (${nights} đêm)`
                              : ebCheckIn ? `Từ ${ebCheckIn.toLocaleDateString('vi-VN')}` : 'Chưa chọn'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mb-2 bg-surface-container-lowest p-2 rounded-xl border border-outline-variant/20">
                          <button type="button" onClick={() => setEbCalMonth(new Date(ebCalMonth.getFullYear(), ebCalMonth.getMonth() - 1, 1))} className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center">
                            <span className="material-symbols-outlined text-sm">chevron_left</span>
                          </button>
                          <span className="font-bold text-xs">{ebCalMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</span>
                          <button type="button" onClick={() => setEbCalMonth(new Date(ebCalMonth.getFullYear(), ebCalMonth.getMonth() + 1, 1))} className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center">
                            <span className="material-symbols-outlined text-sm">chevron_right</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/60 mb-1">
                          {['T2','T3','T4','T5','T6','T7','CN'].map(d => <div key={d}>{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-y-1 justify-items-center">
                          {getEbCalendarDays().map((day, idx) => {
                            if (!day) return <div key={idx} />;
                            const disabled = isEbDateDisabled(day);
                            const isSel = (ebCheckIn && day.getTime() === ebCheckIn.getTime()) || (ebCheckOut && day.getTime() === ebCheckOut.getTime());
                            const inRange = ebCheckIn && ebCheckOut && day > ebCheckIn && day < ebCheckOut;
                            const isHovered = ebCheckIn && !ebCheckOut && ebHoveredDate && day > ebCheckIn && day <= ebHoveredDate;
                            return (
                              <button key={idx} type="button" disabled={disabled}
                                onClick={() => handleEbDayClick(day)}
                                onMouseEnter={() => setEbHoveredDate(day)}
                                onMouseLeave={() => setEbHoveredDate(null)}
                                className={`w-8 h-8 rounded-full text-[11px] font-semibold transition-all
                                  ${disabled ? 'opacity-30 cursor-not-allowed text-on-surface-variant' :
                                    isSel ? 'bg-primary text-on-primary shadow-md' :
                                    inRange || isHovered ? 'bg-primary/20 text-primary' :
                                    'hover:bg-surface-container text-on-surface'}`}>
                                {day.getDate()}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Customer info — 2 cols, no arrival time, no payment method */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="font-semibold text-on-surface-variant">Họ và tên</label>
                          <input type="text" value={ebCustName} onChange={e => setEbCustName(e.target.value)} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="font-semibold text-on-surface-variant">Điện thoại</label>
                          <input type="text" value={ebCustPhone} onChange={e => setEbCustPhone(e.target.value)} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="font-semibold text-on-surface-variant">Email</label>
                          <input type="email" value={ebCustEmail} onChange={e => setEbCustEmail(e.target.value)} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="font-semibold text-on-surface-variant">Quốc tịch</label>
                          <input type="text" value={ebCustNation} onChange={e => setEbCustNation(e.target.value)} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" />
                        </div>
                      </div>

                      {/* Coupon selector */}
                      <div className="flex flex-col gap-1">
                        <label className="font-semibold text-on-surface-variant flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[13px]">sell</span>
                          Mã giảm giá (Không bắt buộc)
                        </label>
                        <select value={ebSelectedCoupon} onChange={e => setEbSelectedCoupon(e.target.value)}
                          className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3 font-medium">
                          <option value="">-- Không áp dụng mã --</option>
                          {coupons.map(c => {
                            const nowStr = new Date().toISOString().substring(0, 10);
                            const isExpired = c.endDate && nowStr > c.endDate;
                            const isNotStarted = c.startDate && nowStr < c.startDate;
                            const usageCount = getCouponUsageCount(c.code);
                            const isLimitReached = c.limit && parseInt(c.limit) > 0 && usageCount >= parseInt(c.limit);
                            
                            let label = `${c.code} — Giảm ${c.discount}% (tối đa ${(c.maxDiscount||0).toLocaleString('vi-VN')}đ, đơn tối thiểu ${c.minPrice.toLocaleString('vi-VN')}đ)`;
                            let isDisabled = false;
                            
                            if (isExpired) {
                              label += " (Hết hạn)";
                              isDisabled = true;
                            } else if (isNotStarted) {
                              label += ` (Hiệu lực từ ${formatDateDMY(c.startDate)})`;
                              isDisabled = true;
                            } else if (isLimitReached) {
                              label += " (Đã hết lượt dùng)";
                              isDisabled = true;
                            }
                            
                            return (
                              <option key={c.code} value={c.code} disabled={isDisabled}>
                                {label}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Special request */}
                      <div className="flex flex-col gap-1">
                        <label className="font-semibold text-on-surface-variant">Yêu cầu đặc biệt</label>
                        <textarea rows="2" value={ebSpecialRequest} onChange={e => setEbSpecialRequest(e.target.value)}
                          className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" placeholder="Nhập yêu cầu nếu có..." />
                      </div>

                      {/* Invoice Summary — show only when dates + room selected */}
                      {ebCheckIn && ebCheckOut && room && (
                        <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-2.5 text-[11px] font-semibold text-on-surface-variant">
                          <span className="font-bold text-on-surface text-xs">Tóm tắt hoá đơn (cập nhật)</span>
                          <div className="flex justify-between">
                            <span>Phòng ({nights} đêm × {room.price.toLocaleString('vi-VN')}đ)</span>
                            <span className="font-bold text-on-surface">{basePrice.toLocaleString('vi-VN')}đ</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Phí dịch vụ (8%)</span>
                            <span className="font-bold text-on-surface">{serviceFee.toLocaleString('vi-VN')}đ</span>
                          </div>
                          {discountAmount > 0 && (
                            <div className="flex justify-between text-green-600">
                              <span>Giảm giá ({ebSelectedCoupon})</span>
                              <span className="font-bold">-{discountAmount.toLocaleString('vi-VN')}đ</span>
                            </div>
                          )}
                          <div className="flex justify-between text-xs font-bold border-t border-outline-variant/10 pt-2 text-on-surface">
                            <span>Tổng hoá đơn mới</span>
                            <span>{total.toLocaleString('vi-VN')}đ</span>
                          </div>
                          <div className="flex justify-between text-xs font-bold text-primary">
                            <span>Đã cọc trước đó</span>
                            <span>{originalDepositPaid.toLocaleString('vi-VN')}đ</span>
                          </div>
                          {remainingToPay > 0 ? (
                            <div className="flex justify-between text-xs font-bold text-red-600 bg-red-50 rounded-xl px-3 py-2 border border-red-200">
                              <span>⚠ Còn lại cần thu thêm</span>
                              <span>{remainingToPay.toLocaleString('vi-VN')}đ</span>
                            </div>
                          ) : refundAmount > 0 ? (
                            <div className="flex justify-between text-xs font-bold text-green-600 bg-green-50 rounded-xl px-3 py-2 border border-green-200">
                              <span>✓ Hoàn lại cho khách</span>
                              <span>{refundAmount.toLocaleString('vi-VN')}đ</span>
                            </div>
                          ) : (
                            <div className="flex justify-between text-xs font-bold text-amber-600">
                              <span>Còn lại khi nhận phòng</span>
                              <span>{(total - originalDepositPaid).toLocaleString('vi-VN')}đ</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-3 justify-end pt-2 border-t border-outline-variant/10">
                        <button type="button" onClick={() => setShowEditBookingModal(false)} className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:bg-surface-container font-bold transition-all">Hủy bỏ</button>
                        <button type="button" onClick={handleEditBookingSave} className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold hover:opacity-90 transition-opacity shadow-sm flex items-center gap-2">
                          <span className="material-symbols-outlined text-sm">save</span>
                          Lưu thay đổi
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}


            {/* TAB: ONSITE BOOKING */}
            {activeTab === 'onsite_booking' && (
              <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-4xl mx-auto text-xs grid grid-cols-1 md:grid-cols-2 gap-6 animate-scaleUp">
                
                {/* Left Column: Form Info */}
                <form onSubmit={handleOnsiteBookingSubmit} className="space-y-4">
                  <h3 className="font-extrabold text-sm text-on-surface border-b border-outline-variant/10 pb-2 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-base">person_add</span>
                    Thông tin khách hàng
                  </h3>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Chọn phòng căn hộ *</label>
                    <select 
                      value={obsRoomId} 
                      onChange={(e) => {
                        setObsRoomId(e.target.value);
                        setObsCheckIn(null);
                        setObsCheckOut(null);
                      }}
                      required
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3"
                    >
                      <option value="">-- Chọn căn trống --</option>
                      {rooms.map(r => (
                        <option key={r.id} value={r.id}>{r.name} ({r.price.toLocaleString('vi-VN')}đ / đêm)</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Họ và tên khách *</label>
                      <input type="text" value={obsCustName} onChange={(e) => setObsCustName(e.target.value)} required placeholder="Nguyễn Văn A" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Số điện thoại *</label>
                      <input type="text" value={obsCustPhone} onChange={(e) => setObsCustPhone(e.target.value)} required placeholder="0912345678" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Email khách</label>
                      <input
                        type="email"
                        value={obsCustEmail}
                        onChange={(e) => handleObsEmailChange(e.target.value)}
                        placeholder="guest@homer.com"
                        className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3"
                      />
                      {obsEmailExists && (
                        <span className="text-[10px] text-amber-600 font-bold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">info</span>
                          Tài khoản đã tồn tại, không cần mật khẩu
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-on-surface-variant">Quốc tịch</label>
                      <input type="text" value={obsCustNation} onChange={(e) => setObsCustNation(e.target.value)} className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3" />
                    </div>
                  </div>

                  {/* Password field - only editable for new accounts */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px]">lock</span>
                      {obsEmailExists ? 'Mật khẩu (tài khoản đã có, không thể thay đổi)' : 'Mật khẩu tài khoản *'}
                    </label>
                    <input
                      type="password"
                      value={obsEmailExists ? '••••••' : obsPassword}
                      onChange={(e) => !obsEmailExists && setObsPassword(e.target.value)}
                      readOnly={obsEmailExists}
                      placeholder={obsEmailExists ? 'Tài khoản đã tồn tại' : 'Nhập mật khẩu cho khách...'}
                      className={`rounded-xl border-outline-variant focus:border-primary focus:ring-primary py-2 px-3 ${
                        obsEmailExists
                          ? 'bg-surface-container/60 text-on-surface-variant/50 cursor-not-allowed opacity-70'
                          : 'bg-transparent'
                      }`}
                    />
                  </div>

                  {/* Coupon selector */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px]">sell</span>
                      Mã giảm giá (Không bắt buộc)
                    </label>
                    <select
                      value={obsSelectedCoupon}
                      onChange={(e) => { setObsSelectedCoupon(e.target.value); setObsDepositInput(''); }}
                      className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-medium"
                    >
                      <option value="">-- Không áp dụng mã --</option>
                      {coupons.map(c => {
                        const nowStr = new Date().toISOString().substring(0, 10);
                        const isExpired = c.endDate && nowStr > c.endDate;
                        const isNotStarted = c.startDate && nowStr < c.startDate;
                        const usageCount = getCouponUsageCount(c.code);
                        const isLimitReached = c.limit && parseInt(c.limit) > 0 && usageCount >= parseInt(c.limit);
                        
                        let label = `${c.code} — Giảm ${c.discount}% (tối đa ${(c.maxDiscount || 0).toLocaleString('vi-VN')}đ, đơn tối thiểu ${c.minPrice.toLocaleString('vi-VN')}đ)`;
                        let isDisabled = false;
                        
                        if (isExpired) {
                          label += " (Hết hạn)";
                          isDisabled = true;
                        } else if (isNotStarted) {
                          label += ` (Hiệu lực từ ${formatDateDMY(c.startDate)})`;
                          isDisabled = true;
                        } else if (isLimitReached) {
                          label += " (Đã hết lượt dùng)";
                          isDisabled = true;
                        }
                        
                        return (
                          <option key={c.code} value={c.code} disabled={isDisabled}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Deposit section - styled exactly like RoomDetail booking */}
                  {(() => {
                    const targetRoom = obsRoomId ? rooms.find(r => String(r.id) === String(obsRoomId)) : null;
                    const hasAllInfo = targetRoom && obsCheckIn && obsCheckOut;
                    const nights = hasAllInfo ? Math.max(1, Math.round((obsCheckOut.getTime() - obsCheckIn.getTime()) / (1000 * 60 * 60 * 24))) : 0;
                    const basePrice = hasAllInfo ? nights * targetRoom.price : 0;
                    const serviceFee = hasAllInfo ? Math.round(basePrice * 0.08) : 0;
                    const rawTotal = basePrice + serviceFee;
                    let discountAmount = 0;
                    if (obsSelectedCoupon && hasAllInfo) {
                      const coupon = coupons.find(c => c.code === obsSelectedCoupon);
                      if (coupon && rawTotal >= coupon.minPrice) {
                        discountAmount = Math.min(Math.round(rawTotal * coupon.discount / 100), coupon.maxDiscount || Infinity);
                      }
                    }
                    const total = rawTotal - discountAmount;
                    const depositAmt = hasAllInfo ? Math.round(total * obsDepositPercent / 100) : 0;
                    const minDeposit = hasAllInfo ? Math.round(total * 0.3) : 0;

                    return (
                      <div className="space-y-3">
                        <label className="block text-[10px] font-bold text-primary tracking-wide uppercase">Nhập số tiền đặt cọc</label>
                        <div className="flex items-center gap-3">
                          {/* Percent box */}
                          <div className="relative flex-grow max-w-[100px]">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={obsDepositPercent}
                              onChange={(e) => handleObsDepositPercentChange(e.target.value)}
                              className="w-full rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 pl-3 pr-6 focus:outline-none font-bold text-xs text-center"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant text-xs">%</span>
                          </div>

                          <span className="text-on-surface font-semibold text-xs text-center shrink-0">hoặc</span>

                          {/* Amount box */}
                          <div className="relative flex-grow">
                            <input
                              type="text"
                              value={hasAllInfo ? (obsDepositInput || depositAmt.toLocaleString('vi-VN')) : obsDepositInput}
                              onChange={(e) => handleObsDepositAmountChange(e.target.value)}
                              placeholder={hasAllInfo ? 'Ví dụ: 1.782.000' : 'Chọn phòng & ngày trước'}
                              className="w-full rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-4 focus:outline-none font-bold text-xs"
                            />
                          </div>
                        </div>

                        {hasAllInfo && (
                          <p className="text-[11px] text-on-surface-variant/80 font-medium">
                            Cọc tối thiểu: <strong className="text-on-surface font-bold">{minDeposit.toLocaleString('vi-VN')}đ</strong>
                          </p>
                        )}

                        {/* Invoice summary */}
                        {hasAllInfo && (
                          <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-2.5 font-semibold text-on-surface-variant text-[11px]">
                            <span className="font-bold text-on-surface text-xs">Tóm tắt hoá đơn</span>
                            <div className="flex justify-between">
                              <span>Phòng ({nights} đêm × {targetRoom.price.toLocaleString('vi-VN')}đ)</span>
                              <span className="font-bold text-on-surface">{basePrice.toLocaleString('vi-VN')}đ</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Phí dịch vụ (8%)</span>
                              <span className="font-bold text-on-surface">{serviceFee.toLocaleString('vi-VN')}đ</span>
                            </div>
                            {discountAmount > 0 && (
                              <div className="flex justify-between text-green-600">
                                <span>Giảm giá ({obsSelectedCoupon})</span>
                                <span className="font-bold">-{discountAmount.toLocaleString('vi-VN')}đ</span>
                              </div>
                            )}
                            <div className="flex justify-between text-xs font-bold border-t border-outline-variant/10 pt-2 text-on-surface">
                              <span>Tổng hoá đơn</span>
                              <span>{total.toLocaleString('vi-VN')}đ</span>
                            </div>
                            <div className="flex justify-between text-xs font-bold text-primary">
                              <span>Cọc thanh toán trước ({obsDepositPercent}%)</span>
                              <span>{depositAmt.toLocaleString('vi-VN')}đ</span>
                            </div>
                            <div className="flex justify-between text-xs font-bold text-amber-600">
                              <span>Còn lại khi nhận phòng</span>
                              <span>{(total - depositAmt).toLocaleString('vi-VN')}đ</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Payment method only (no payment status) */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Hình thức thanh toán</label>
                    <select value={obsPayMethod} onChange={(e) => setObsPayMethod(e.target.value)} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3">
                      <option value="cash">Tiền mặt (Onsite)</option>
                      <option value="bank_transfer">Chuyển khoản</option>
                    </select>
                  </div>

                  <button type="submit" className="w-full py-3 bg-primary text-on-primary font-bold rounded-2xl shadow-lg hover:opacity-90 transition-opacity uppercase tracking-wider text-xs">Tạo đơn đặt tại chỗ</button>
                </form>

                {/* Right Column: Live Calendar Availability */}
                <div className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-on-surface uppercase border-b border-outline-variant/10 pb-2 mb-3 flex items-center justify-between">
                      <span>Chọn lịch biểu đặt phòng</span>
                      <span className="text-[10px] text-primary bg-primary/10 border border-primary/20 rounded px-2 py-0.5">
                        {obsCheckIn && obsCheckOut 
                          ? `${obsCheckIn.toLocaleDateString('vi-VN')} đến ${obsCheckOut.toLocaleDateString('vi-VN')}` 
                          : 'Chưa chọn đủ ngày'}
                      </span>
                    </h4>

                    {obsRoomId ? (
                      <div>
                        {/* Cal month header */}
                        <div className="flex items-center justify-between mb-3 bg-surface-container-lowest p-2 rounded-xl border border-outline-variant/20 shadow-sm">
                          <button type="button" onClick={() => setObsCalMonth(new Date(obsCalMonth.getFullYear(), obsCalMonth.getMonth() - 1, 1))} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface">
                            <span className="material-symbols-outlined text-base">chevron_left</span>
                          </button>
                          <span className="font-bold text-xs text-on-surface">
                            {obsCalMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                          </span>
                          <button type="button" onClick={() => setObsCalMonth(new Date(obsCalMonth.getFullYear(), obsCalMonth.getMonth() + 1, 1))} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface">
                            <span className="material-symbols-outlined text-base">chevron_right</span>
                          </button>
                        </div>

                        {/* Calendar Grid */}
                        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2">
                          <div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div>
                        </div>
                        
                        <div className="grid grid-cols-7 gap-y-1 justify-items-center">
                          {getObsCalendarDays().map((day, idx) => {
                            if (!day) return <div key={idx}></div>;
                            
                            const isBlocked = isCalendarObsDisabled(day);
                            const isSel = (obsCheckIn && day.getTime() === obsCheckIn.getTime()) || (obsCheckOut && day.getTime() === obsCheckOut.getTime());
                            
                            let inRange = false;
                            if (obsCheckIn && obsCheckOut && day > obsCheckIn && day < obsCheckOut) {
                              inRange = true;
                            } else if (obsCheckIn && !obsCheckOut && obsHoveredDate && day > obsCheckIn && day <= obsHoveredDate) {
                              inRange = true;
                            }

                            const dayTime = day.getTime();
                            const parseYYYYMMDD = (str) => {
                              const parts = str.split('-');
                              const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                              d.setHours(0,0,0,0); return d;
                            };

                            const targetRoom = rooms.find(r => String(r.id) === String(obsRoomId));
                            const isMaint = targetRoom && (targetRoom.maintenanceDates || []).some(range => {
                              const rStart = parseYYYYMMDD(range.start);
                              const rEnd = parseYYYYMMDD(range.end);
                              return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
                            });

                            const isBooked = bookings.some(b => {
                              if (String(b.roomId) !== String(obsRoomId)) return false;
                              if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
                              const bStart = new Date(b.checkIn || b.checkin);
                              const bEnd = new Date(b.checkOut || b.checkout);
                              bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
                              return (dayTime >= bStart.getTime() && dayTime < bEnd.getTime());
                            }) || (targetRoom && (targetRoom.bookedDates || []).some(range => {
                              const rStart = parseYYYYMMDD(range.start);
                              const rEnd = parseYYYYMMDD(range.end);
                              return (dayTime >= rStart.getTime() && dayTime < rEnd.getTime());
                            }));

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
                              dayColorClass = "text-on-surface hover:bg-surface-container-lowest border border-transparent";
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={isBlocked}
                                onClick={() => handleObsDayClick(day)}
                                onMouseEnter={() => !obsCheckOut && setObsHoveredDate(day)}
                                onMouseLeave={() => setObsHoveredDate(null)}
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
                    ) : (
                      <div className="text-center py-16 text-on-surface-variant/60 font-semibold">Vui lòng chọn căn hộ bên trái để hiển thị sơ đồ lịch trống.</div>
                    )}
                  </div>

                  {obsCheckIn && obsCheckOut && (
                    <div className="mt-4 border-t border-outline-variant/10 pt-3 flex justify-between font-bold text-xs">
                      <span>Tổng chi phí (gồm 8% VAT):</span>
                      <span className="text-primary">
                        {obsRoomId && (
                          (Math.max(1, Math.round((obsCheckOut.getTime() - obsCheckIn.getTime()) / (1000 * 60 * 60 * 24))) * 
                          rooms.find(r => String(r.id) === String(obsRoomId)).price * 1.08
                          ).toLocaleString('vi-VN')
                        )}đ
                      </span>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB: COUPONS */}
            {activeTab === 'coupons' && (
              <div className="space-y-6 text-xs">
                {showCouponForm && (
                  <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm max-w-sm mx-auto animate-scaleUp">
                    <h3 className="font-bold text-sm text-on-surface border-b border-outline-variant/10 pb-2 mb-4">
                      {editingCouponCode ? `Chỉnh sửa mã: ${editingCouponCode}` : 'Thiết lập mã giảm giá mới'}
                    </h3>
                    <form onSubmit={handleCouponSubmit} className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Mã Code (Chữ in hoa) *</label>
                        <input 
                          type="text" 
                          value={formCouponCode} 
                          onChange={(e) => setFormCouponCode(e.target.value.toUpperCase())} 
                          required 
                          disabled={!!editingCouponCode}
                          placeholder="Ví dụ: HOMER70" 
                          className="rounded-xl border-outline-variant bg-transparent disabled:bg-surface-container disabled:text-on-surface-variant/60 focus:border-primary focus:ring-primary py-2 px-3 uppercase focus:outline-none font-bold" 
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Tỷ lệ giảm (%) *</label>
                        <input type="number" value={formCouponDiscount} onChange={(e) => setFormCouponDiscount(parseInt(e.target.value) || 0)} required min="1" max="100" className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Số tiền đơn hàng tối thiểu *</label>
                        <input type="number" value={formCouponMinPrice} onChange={(e) => setFormCouponMinPrice(parseInt(e.target.value) || 0)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Giới hạn giảm tối đa *</label>
                        <input type="number" value={formCouponMaxDiscount} onChange={(e) => setFormCouponMaxDiscount(parseInt(e.target.value) || 0)} required className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="font-semibold text-on-surface-variant">Giới hạn số lượng sử dụng (Để trống nếu không giới hạn)</label>
                        <input 
                          type="number" 
                          value={formCouponLimit} 
                          onChange={(e) => setFormCouponLimit(e.target.value)} 
                          placeholder="Không giới hạn" 
                          min="1"
                          className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold" 
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Ngày bắt đầu</label>
                          <input 
                            type="date" 
                            value={formCouponStartDate} 
                            onChange={(e) => setFormCouponStartDate(e.target.value)} 
                            max={formCouponEndDate || undefined}
                            className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold text-on-surface" 
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="font-semibold text-on-surface-variant">Ngày kết thúc</label>
                          <input 
                            type="date" 
                            value={formCouponEndDate} 
                            onChange={(e) => setFormCouponEndDate(e.target.value)} 
                            min={formCouponStartDate || undefined}
                            className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 font-semibold text-on-surface" 
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end pt-3">
                        <button type="button" onClick={() => setShowCouponForm(false)} className="px-4 py-2 border rounded-xl hover:bg-surface-container font-bold">Hủy</button>
                        <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded-xl font-bold">Lưu mã</button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                        <th className="p-4">Mã Code</th>
                        <th className="p-4">Tỷ lệ giảm</th>
                        <th className="p-4">Đơn tối thiểu</th>
                        <th className="p-4">Giảm tối đa</th>
                        <th className="p-4">Lượt sử dụng</th>
                        <th className="p-4">Thời gian hiệu lực</th>
                        <th className="p-4 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map((c, i) => {
                        const usageCount = getCouponUsageCount(c.code);
                        const limitText = c.limit ? `${usageCount} / ${c.limit}` : `${usageCount} / ∞`;
                        const startText = c.startDate ? new Date(c.startDate).toLocaleDateString('vi-VN') : '—';
                        const endText = c.endDate ? new Date(c.endDate).toLocaleDateString('vi-VN') : '—';
                        const periodText = (c.startDate || c.endDate) ? `${startText} đến ${endText}` : 'Không giới hạn';
                        
                        return (
                          <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                            <td className="p-4 font-bold text-primary">{c.code}</td>
                            <td className="p-4 font-bold text-on-surface">{c.discount}%</td>
                            <td className="p-4">{c.minPrice.toLocaleString('vi-VN')}đ</td>
                            <td className="p-4 font-bold text-green-700">{c.maxDiscount.toLocaleString('vi-VN')}đ</td>
                            <td className="p-4">
                              <span className="font-semibold text-on-surface">{limitText}</span>
                            </td>
                            <td className="p-4 text-on-surface-variant font-medium">{periodText}</td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button onClick={() => handleOpenEditCoupon(c)} className="p-2 border border-primary text-primary hover:bg-primary-container/20 rounded-xl" title="Sửa mã giảm giá">
                                  <span className="material-symbols-outlined text-[16px]">edit</span>
                                </button>
                                <button onClick={() => handleCouponDelete(c.code)} className="p-2 border border-error text-error hover:bg-error-container/20 rounded-xl" title="Xóa mã giảm giá">
                                  <span className="material-symbols-outlined text-[16px]">delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: REVIEWS */}
            {activeTab === 'reviews' && (
              <div className="space-y-6 text-xs animate-scaleUp">
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold">
                        <th className="p-4">Khách hàng</th>
                        <th className="p-4">Phòng</th>
                        <th className="p-4">Đánh giá</th>
                        <th className="p-4">Nội dung bình luận</th>
                        <th className="p-4 text-right">Kiểm duyệt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reviews.map((rev, i) => (
                        <tr key={i} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                          <td className="p-4 font-bold text-on-surface">{rev.name}</td>
                          <td className="p-4 font-medium text-on-surface-variant">Phòng #{rev.roomId}</td>
                          <td className="p-4">
                            <div className="flex text-primary">
                              {[...Array(5)].map((_, idx) => (
                                <span key={idx} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: `'FILL' ${idx < rev.stars ? 1 : 0}` }}>star</span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4">
                            <p className="text-on-surface-variant font-medium max-w-sm" style={{ wordBreak: 'break-word' }} title={rev.comment}>{rev.comment}</p>
                            
                            {/* Guest Review Images */}
                            {rev.images && rev.images.length > 0 && (
                              <div className="flex gap-1.5 mt-2 flex-wrap">
                                {rev.images.map((img, imgIdx) => (
                                  <img 
                                    key={imgIdx}
                                    src={img} 
                                    alt={`review-${imgIdx}`} 
                                    onClick={() => setSelectedReviewImg(img)}
                                    className="w-10 h-10 object-cover rounded-lg border border-outline-variant/30 hover:opacity-90 hover:scale-105 active:scale-95 transition-all cursor-zoom-in shadow-sm" 
                                  />
                                ))}
                              </div>
                            )}

                            {rev.violated && <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold border border-red-200 mt-2.5 block w-fit">⚠️ Vi phạm chính sách - Ẩn hiển thị</span>}
                          </td>
                          <td className="p-4 text-right">
                            <button 
                              onClick={() => handleToggleReviewViolation(rev.id)} 
                              className={`px-3 py-1.5 rounded-lg font-bold text-[10px] border transition-all ${
                                rev.violated 
                                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' 
                                  : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {rev.violated ? 'Phục hồi hiển thị' : 'Gỡ bỏ (Ẩn)'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* Room Maintenance Scheduler Modal */}
      {showMaintModal && maintRoom && (
        <div className="fixed inset-0 bg-black/60 z-[250] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between shrink-0">
              <h3 className="font-extrabold text-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500 font-bold">build_circle</span>
                Thiết lập bảo trì - <span className="text-primary font-bold">{maintRoom.name}</span>
              </h3>
              <button 
                onClick={() => setShowMaintModal(false)}
                className="w-8 h-8 rounded-full border border-outline-variant/50 hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-grow p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 text-xs">
              
              {/* Left Column: Calendar Selection */}
              <div className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-xs text-on-surface-variant">Chọn khoảng ngày bảo trì:</span>
                  <span className={`text-[10px] font-bold rounded px-2 py-0.5 border ${
                    maintCheckIn && maintCheckOut 
                      ? 'text-green-700 bg-green-50 border-green-200' 
                      : 'text-primary bg-primary/10 border-primary/20'
                  }`}>
                    {maintCheckIn && maintCheckOut 
                      ? `${maintCheckIn.toLocaleDateString('vi-VN')} đến ${maintCheckOut.toLocaleDateString('vi-VN')}` 
                      : 'Chưa chọn ngày'}
                  </span>
                </div>

                {/* Navigation Calendar */}
                <div className="flex items-center justify-between mb-3 bg-surface-container-lowest p-2 rounded-xl border border-outline-variant/20 shadow-sm">
                  <button type="button" onClick={() => setMaintCalMonth(new Date(maintCalMonth.getFullYear(), maintCalMonth.getMonth() - 1, 1))} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface">
                    <span className="material-symbols-outlined text-base">chevron_left</span>
                  </button>
                  <span className="font-bold text-xs text-on-surface">
                    {maintCalMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                  </span>
                  <button type="button" onClick={() => setMaintCalMonth(new Date(maintCalMonth.getFullYear(), maintCalMonth.getMonth() + 1, 1))} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors text-on-surface-variant hover:text-on-surface">
                    <span className="material-symbols-outlined text-base">chevron_right</span>
                  </button>
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2">
                  <div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div>
                </div>

                <div className="grid grid-cols-7 gap-y-1 justify-items-center">
                  {getMaintCalendarDays().map((day, idx) => {
                    if (!day) return <div key={idx}></div>;
                    
                    const isBlocked = isCalendarMaintDisabled(day);
                    const isSel = (maintCheckIn && day.getTime() === maintCheckIn.getTime()) || (maintCheckOut && day.getTime() === maintCheckOut.getTime());
                    
                    let inRange = false;
                    if (maintCheckIn && maintCheckOut && day > maintCheckIn && day < maintCheckOut) {
                      inRange = true;
                    } else if (maintCheckIn && !maintCheckOut && maintHoveredDate && day > maintCheckIn && day <= maintHoveredDate) {
                      inRange = true;
                    }

                    const dayTime = day.getTime();
                    const parseYYYYMMDD = (str) => {
                      const parts = str.split('-');
                      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                      d.setHours(0,0,0,0); return d;
                    };

                    const isBooked = bookings.some(b => {
                      if (String(b.roomId) !== String(maintRoom?.id)) return false;
                      if (b.status === 'Đã hủy' || b.status === 'Yêu cầu hủy đã duyệt') return false;
                      const bStart = new Date(b.checkIn || b.checkin);
                      const bEnd = new Date(b.checkOut || b.checkout);
                      bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
                      return (dayTime >= bStart.getTime() && dayTime < bEnd.getTime());
                    });

                    const isMaint = (maintRoom?.maintenanceDates || []).some(range => {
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
                      dayColorClass = "text-on-surface hover:bg-surface-container-lowest border border-transparent";
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isBlocked}
                        onClick={() => handleMaintDayClick(day)}
                        onMouseEnter={() => !maintCheckOut && setMaintHoveredDate(day)}
                        onMouseLeave={() => setMaintHoveredDate(null)}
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

                {/* Reason description input */}
                <div className="flex flex-col gap-1.5 pt-2">
                  <label className="font-semibold text-[10px] text-on-surface-variant uppercase tracking-wider">Lý do / Nội dung bảo trì *</label>
                  <input 
                    type="text" 
                    value={maintNote} 
                    onChange={(e) => setMaintNote(e.target.value)}
                    placeholder="Ví dụ: Sơn sửa tường, sửa máy lạnh..." 
                    className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 text-xs focus:outline-none"
                  />
                </div>
              </div>

              {/* Right Column: Existing Schedules */}
              <div className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 flex flex-col h-full min-h-[300px]">
                <h4 className="font-bold text-xs text-on-surface uppercase tracking-wider border-b border-outline-variant/10 pb-2 mb-3 flex items-center gap-1.5 shrink-0">
                  <span className="material-symbols-outlined text-xs text-primary font-bold">engineering</span>
                  Lịch bảo trì phòng đã thiết lập
                </h4>
                
                <div className="flex-grow overflow-y-auto max-h-[300px]">
                  {!maintRoom.maintenanceDates || maintRoom.maintenanceDates.length === 0 ? (
                    <div className="text-center py-12 text-on-surface-variant opacity-60">Chưa có lịch bảo trì nào được thiết lập.</div>
                  ) : (
                    <ul className="space-y-2">
                      {maintRoom.maintenanceDates.map((m, i) => (
                        <li key={i} className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-3 flex justify-between items-start gap-4">
                          <div className="space-y-1">
                            <div className="font-bold text-on-surface">{formatDateDMY(m.start)} đến {formatDateDMY(m.end)}</div>
                            <p className="text-[10px] text-on-surface-variant leading-relaxed italic">"{m.note}"</p>
                          </div>
                          <button onClick={() => deleteMaintenanceSchedule(m.start)} className="text-error font-bold text-[10px] hover:underline shrink-0">Gỡ bỏ</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-outline-variant/20 flex gap-3 justify-end shrink-0">
              <button onClick={() => setShowMaintModal(false)} className="px-5 py-2.5 rounded-xl border border-outline-variant font-bold text-xs hover:bg-surface-container-low">Đóng</button>
              <button onClick={saveMaintenanceSchedule} className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-90 font-bold shadow-sm text-xs flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">save</span> Lưu bảo trì
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Lightbox for Review Images */}
      {selectedReviewImg && (
        <div className="fixed inset-0 z-[300] bg-black/80 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setSelectedReviewImg(null)}>
          <div className="relative max-w-3xl max-h-[85vh] bg-surface rounded-3xl overflow-hidden shadow-2xl p-2" onClick={e => e.stopPropagation()}>
            <button 
              type="button" 
              onClick={() => setSelectedReviewImg(null)}
              className="absolute top-4 right-4 bg-black/40 hover:bg-black/60 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
            <img 
              src={selectedReviewImg} 
              alt="Full size review" 
              className="max-w-full max-h-[80vh] object-contain rounded-2xl" 
            />
          </div>
        </div>
      )}

    </div>
  );
}
