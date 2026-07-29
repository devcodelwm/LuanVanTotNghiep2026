export const HomerAPI = {
  getRooms: () => {
    let rooms = JSON.parse(localStorage.getItem('homer_rooms') || '[]');
    let updated = false;
    rooms.forEach(r => {
      if (!r.maintenanceDates) { r.maintenanceDates = []; updated = true; }
      if (!r.bookedDates) { r.bookedDates = []; updated = true; }
    });
    if (updated) localStorage.setItem('homer_rooms', JSON.stringify(rooms));
    return rooms;
  },
  
  saveRoom: (roomData) => {
    let rooms = HomerAPI.getRooms();
    const index = rooms.findIndex(r => r.id === roomData.id);
    if (index > -1) {
      rooms[index] = { ...rooms[index], ...roomData };
      
      // Sync roomName and roomImage to existing bookings
      const roomIdStr = String(roomData.id);
      const newRoomName = roomData.name;
      const newRoomImage = roomData.images && roomData.images.length > 0 ? roomData.images[0] : '';
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('homer_bookings_')) {
          try {
            let userBookings = JSON.parse(localStorage.getItem(key) || '[]');
            let changed = false;
            userBookings = userBookings.map(b => {
              if (String(b.roomId) === roomIdStr) {
                let updatedBooking = { ...b };
                if (newRoomName && b.roomName !== newRoomName) {
                  updatedBooking.roomName = newRoomName;
                  changed = true;
                }
                if (newRoomImage && b.roomImage !== newRoomImage) {
                  updatedBooking.roomImage = newRoomImage;
                  changed = true;
                }
                return updatedBooking;
              }
              return b;
            });
            if (changed) {
              localStorage.setItem(key, JSON.stringify(userBookings));
            }
          } catch (e) {}
        }
      }
    } else {
      rooms.push(roomData);
    }
    localStorage.setItem('homer_rooms', JSON.stringify(rooms));
    return rooms;
  },
  
  deleteRoom: (id) => {
    let rooms = HomerAPI.getRooms();
    rooms = rooms.filter(r => r.id !== id);
    localStorage.setItem('homer_rooms', JSON.stringify(rooms));
    return rooms;
  },

  checkRoomAvailability: (roomId, checkInDate, checkOutDate) => {
    if (!checkInDate || !checkOutDate) return true;
    
    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return true;
    
    start.setHours(0,0,0,0);
    end.setHours(0,0,0,0);
    const startMs = start.getTime();
    const endMs = end.getTime();

    const bookings = HomerAPI.getBookings().filter(b => 
      String(b.roomId) === String(roomId) && 
      (b.status === 'Đã xác nhận' || b.status === 'Chờ xác nhận')
    );
    
    const bookingOverlap = bookings.some(b => {
      const bStart = new Date(b.checkIn || b.checkin);
      const bEnd = new Date(b.checkOut || b.checkout);
      bStart.setHours(0,0,0,0); bEnd.setHours(0,0,0,0);
      return (startMs < bEnd.getTime() && endMs > bStart.getTime());
    });
    if (bookingOverlap) return false;

    const rooms = HomerAPI.getRooms();
    const room = rooms.find(r => String(r.id) === String(roomId));
    if (!room) return false;

    const parseYYYYMMDD = (str) => {
      const parts = str.split('-');
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      d.setHours(0,0,0,0); return d;
    };

    const staticBookedOverlap = (room.bookedDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (startMs < rEnd.getTime() && endMs > rStart.getTime());
    });
    if (staticBookedOverlap) return false;

    const maintenanceOverlap = (room.maintenanceDates || []).some(range => {
      const rStart = parseYYYYMMDD(range.start);
      const rEnd = parseYYYYMMDD(range.end);
      return (startMs < rEnd.getTime() && endMs > rStart.getTime());
    });
    if (maintenanceOverlap) return false;

    return true;
  },

  getBookings: (email = null) => {
    if (email) {
      return JSON.parse(localStorage.getItem(`homer_bookings_${email}`) || '[]');
    }
    let allBookings = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('homer_bookings_')) {
        const userEmail = key.replace('homer_bookings_', '');
        try {
          const userBookings = JSON.parse(localStorage.getItem(key) || '[]');
          userBookings.forEach((b, index) => {
            allBookings.push({ ...b, userEmail, userBookingIndex: index });
          });
        } catch (e) {}
      }
    }
    return allBookings;
  },

  createBooking: (bookingData, email) => {
    let bookings = JSON.parse(localStorage.getItem(`homer_bookings_${email}`) || '[]');
    bookings.unshift(bookingData);
    localStorage.setItem(`homer_bookings_${email}`, JSON.stringify(bookings));
    return bookings;
  },

  getUsers: () => {
    return JSON.parse(localStorage.getItem('homer_users') || '[]');
  },

  // --- Extended API methods for Admin, Manager and Profile Dashboards ---
  saveUser: (userData) => {
    let users = HomerAPI.getUsers();
    const index = users.findIndex(u => u.email.toLowerCase() === userData.email.toLowerCase());
    if (index > -1) {
      users[index] = { ...users[index], ...userData };
    } else {
      users.push(userData);
    }
    localStorage.setItem('homer_users', JSON.stringify(users));
    return users;
  },

  deleteUser: (email) => {
    let users = HomerAPI.getUsers();
    users = users.filter(u => u.email.toLowerCase() !== email.toLowerCase());
    localStorage.setItem('homer_users', JSON.stringify(users));
    return users;
  },

  updateUserProfile: (email, updatedData) => {
    const profileKey = 'homer_profile_' + email;
    let currentProfile = JSON.parse(localStorage.getItem(profileKey) || '{}');
    currentProfile = { ...currentProfile, ...updatedData };
    localStorage.setItem(profileKey, JSON.stringify(currentProfile));
    
    let users = HomerAPI.getUsers();
    const userIdx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIdx > -1) {
      users[userIdx] = { ...users[userIdx], ...updatedData };
      localStorage.setItem('homer_users', JSON.stringify(users));
    }
    return currentProfile;
  },

  getUserProfile: (email) => {
    const profileKey = 'homer_profile_' + email;
    return JSON.parse(localStorage.getItem(profileKey) || '{}');
  },

  updateBookingStatus: (email, bookingIndex, status, refundInfo = '') => {
    let bookings = JSON.parse(localStorage.getItem(`homer_bookings_${email}`) || '[]');
    if (bookings[bookingIndex]) {
      bookings[bookingIndex].status = status;
      if (refundInfo) {
        bookings[bookingIndex].refundInfo = refundInfo;
      }
      localStorage.setItem(`homer_bookings_${email}`, JSON.stringify(bookings));
    }
    return bookings;
  },

  updateBooking: (email, bookingIndex, updatedData) => {
    let bookings = JSON.parse(localStorage.getItem(`homer_bookings_${email}`) || '[]');
    if (bookings[bookingIndex]) {
      bookings[bookingIndex] = { ...bookings[bookingIndex], ...updatedData };
      localStorage.setItem(`homer_bookings_${email}`, JSON.stringify(bookings));
    }
    return bookings;
  },

  getCoupons: () => {
    let coupons = JSON.parse(localStorage.getItem('homer_coupons') || '[]');
    return coupons;
  },

  saveCoupon: (couponData) => {
    let coupons = HomerAPI.getCoupons();
    const index = coupons.findIndex(c => c.code.toUpperCase() === couponData.code.toUpperCase());
    if (index > -1) {
      coupons[index] = { ...coupons[index], ...couponData };
    } else {
      coupons.push(couponData);
    }
    localStorage.setItem('homer_coupons', JSON.stringify(coupons));
    return coupons;
  },

  deleteCoupon: (code) => {
    let coupons = HomerAPI.getCoupons();
    coupons = coupons.filter(c => c.code.toUpperCase() !== code.toUpperCase());
    localStorage.setItem('homer_coupons', JSON.stringify(coupons));
    return coupons;
  },

  getRoomTypes: () => {
    let types = JSON.parse(localStorage.getItem('homer_room_types') || '[]');
    return types;
  },

  saveRoomType: (typeData) => {
    let types = HomerAPI.getRoomTypes();
    const index = types.findIndex(t => t.name.toLowerCase() === typeData.name.toLowerCase());
    if (index > -1) {
      types[index] = { ...types[index], ...typeData };
    } else {
      types.push(typeData);
    }
    localStorage.setItem('homer_room_types', JSON.stringify(types));
    return types;
  },

  deleteRoomType: (name) => {
    let types = HomerAPI.getRoomTypes();
    types = types.filter(t => t.name.toLowerCase() !== name.toLowerCase());
    localStorage.setItem('homer_room_types', JSON.stringify(types));
    return types;
  },

  getReviews: () => {
    let reviews = JSON.parse(localStorage.getItem('homer_reviews') || '[]');
    return reviews;
  },

  deleteReview: (reviewId) => {
    let reviews = HomerAPI.getReviews();
    reviews = reviews.filter(r => r.id !== reviewId);
    localStorage.setItem('homer_reviews', JSON.stringify(reviews));
    return reviews;
  },

  toggleReviewViolation: (reviewId) => {
    let reviews = HomerAPI.getReviews();
    const idx = reviews.findIndex(r => r.id === reviewId);
    if (idx > -1) {
      const review = reviews[idx];
      const isViolated = !review.violated;
      reviews[idx].violated = isViolated;
      localStorage.setItem('homer_reviews', JSON.stringify(reviews));

      if (review.email && review.bookingCode) {
        let bookings = JSON.parse(localStorage.getItem(`homer_bookings_${review.email}`) || '[]');
        const bIdx = bookings.findIndex(b => b.code === review.bookingCode);
        if (bIdx > -1) {
          bookings[bIdx].reviewViolated = isViolated;
          localStorage.setItem(`homer_bookings_${review.email}`, JSON.stringify(bookings));
        }
      }
    }
    return reviews;
  }
};

export default HomerAPI;
