export const initializeMockData = () => {
  // Migrate existing rooms in localStorage to clear static bookedDates
  const existingRooms = localStorage.getItem('homer_rooms');
  if (existingRooms) {
    try {
      const parsed = JSON.parse(existingRooms);
      let changed = false;
      parsed.forEach(r => {
        if (r.bookedDates && r.bookedDates.length > 0) {
          r.bookedDates = [];
          changed = true;
        }
      });
      if (changed) {
        localStorage.setItem('homer_rooms', JSON.stringify(parsed));
      }
    } catch (e) {}
  }

  // 1. Init Default Rooms
  if (!localStorage.getItem('homer_rooms')) {
    const defaultListings = [
      {
        id: 1, name: "Căn Studio 101", rating: "4.98", categories: ["studio"], price: 1200000, maxGuests: 2, floor: 10, area: 35, bedrooms: 1, bathrooms: 1,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuA6bm84ErYn6c63-IXVyroNtyhs02IBJfKyK0GA4r_ZFwLlD59c4PWvUc5l9OgYzjyGYFPpJrk1wciJUSNi6tFpJ22raqGmLDiJoLuqcu4fTyo5xaxpUj29iOlUXjOocj3C0cr4wohQh8cXWPGMU30QSp2yAaz3UlYkSc4TSVbIyijZRpVzclTUXU5w44U7zFHTYd2_9WUyU4SO-AJLJFJRcp6rtE11m0jzm0cv9d6Ivy9CCnYgMA-rhk0YrE4hOmL7Q_CXF9dyflnA",
        description: "Không gian sống hiện đại với view thành phố tuyệt đẹp từ tầng cao. Phòng được trang bị nội thất cao cấp, ánh sáng tự nhiên tràn ngập và đầy đủ tiện nghi bếp.", amenities: ["wifi", "ac", "kitchen"], extraImages: [], bookedDates: []
      },
      {
        id: 2, name: "Penthouse Diamond", rating: "5.0", categories: ["penthouse", "pool"], price: 5500000, maxGuests: 6, floor: 30, area: 200, bedrooms: 3, bathrooms: 3,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDHd79JlUXN3aMX3T5vfM2XlYOO-lTalgmE9755i0qYb1NyepzqLBkG2AdJfxBNcYNdHok3ERXWtvK3mWbl4TRsYJTHj1zek1e5S8DaUqEJMpJvLe6j_Dud0zPaoMQUvvR2HhWP3QN1PIaKLAx78f2DUishVsF-E8K6EW-ITwpNmo8ksf5prW5A2WKrjYOwPfLKfwtlhJ_ts6-ZftdKzQJsgoE4vdsKWnQ0eAzJLl8lFBYME0vkq0XSNr1tJo7TcdcbJNQgBnw60C5_",
        description: "Penthouse đỉnh cao sang trọng với hồ bơi riêng trên sân thượng, phòng khách rộng lớn và tầm nhìn 360 độ bao quát toàn thành phố.", amenities: ["wifi", "ac", "pool", "kitchen", "gym", "parking"], extraImages: [], bookedDates: []
      },
      {
        id: 3, name: "Garden Suite 204", rating: "4.95", categories: ["garden"], price: 1800000, maxGuests: 3, floor: 2, area: 50, bedrooms: 1, bathrooms: 1,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAlohV39A0ZUSluLwpIrSidHavEls-gwbwsNsWqHi8zy-YnTOowgrMSjjOg-RQT6bjm2LaRNvnpFKeICXaUrNr3BptCWxPXCrlR0HrBH6nX6_IEP4zvNY__YWaTzOMLzXuV8HXnaeM8jLR1EK3mwmTW63Xz1qVIKD6YQuKGreldvK6nmqhYZUN-zJbFaWoXuBEMxj558DwrdyFVl72uZr8ViPhjQeMl6nMTO9RZ5CJCnPnt-hp5Wz0XZNvUYru9xbNtLJbiFUkYNXYJ",
        description: "Suite nhìn ra khu vườn xanh mướt tĩnh lặng, lý tưởng cho những ai muốn nghỉ ngơi thư giãn.", amenities: ["wifi", "ac", "parking"], extraImages: [], bookedDates: []
      },
      {
        id: 4, name: "Family Room 301", rating: "4.92", categories: ["family"], price: 2200000, maxGuests: 5, floor: 3, area: 80, bedrooms: 2, bathrooms: 2,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuByBXniDQrZrJBn8U08efVP7qNBX1F_xZR6S2SqNO9xW0-zjmZnwyfWbOohjAPs9MhfdLzIhVQKPqd71FDzcXDg1FhpOi2WS6TtWKI-UUx1G3RfTXtxgho0f-dijC-TWWkchY3ldhGm5UmpULj4YYDDOwVZerIw7lirO-yKDsA-HBNsJzXyEqvaSpRnmWziNVvbdUVIkVbbh58BNIPBZf9GYe88XKiX7l4JQlznvDfD_hlORmDHyNs74cBHn7Z5XAWXKw2MjZl1Zu8e",
        description: "Không gian mở rộng rãi, gần công viên xanh. Thiết kế thân thiện gia đình.", amenities: ["wifi", "ac", "kitchen", "parking"], extraImages: [], bookedDates: []
      },
      {
        id: 5, name: "Sky View Studio", rating: "4.89", categories: ["studio"], price: 1500000, maxGuests: 2, floor: 15, area: 40, bedrooms: 1, bathrooms: 1,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAXusUM9Tbinocm_sgoebTisC75JdH_0eQuB6gp-qsSeQRrP_mt0lk-NxKj47lX6fOglxSI7mQ1CoQ3KOHEjCHDu28eRA_rpl82QVvM4c7OM0-j3S3ssS63xxAaz1VDY10MA1IUusMyZWMpCSQ1BDfpzQ6k4RPlg64iGFMWseUMgQkJbH7ho7-3I8M1STmnq1f42iZnbAaO0WZobRM_kMhobyrRkeAp0zbzjgFDPjPIxFR5afz7qt77vF5Y7WU5G3rlgBx6wKjbabiZ",
        description: "Ban công rộng thoáng, view hoàng hôn đẹp nhất tòa nhà.", amenities: ["wifi", "ac", "kitchen"], extraImages: [], bookedDates: []
      },
      {
        id: 6, name: "Cozy Room 105", rating: "4.99", categories: ["family"], price: 1350000, maxGuests: 4, floor: 1, area: 45, bedrooms: 1, bathrooms: 1,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDcFhIDpkHvry1I6LEKyN8LhMV0h3NrQx2xezTtnuv-T03sjU4NKpRIQwORTMlMWwKc7SjOV8tA_14W4pYkWI_5gY5EG25VDlQ-imNn5-w61Yj9zLTpfsat33ly-alJh01WyuEQf2K-JS_dmtPWMiyjkindca9AKMbehtRXqQ7bH68dfQDBgAYa-qG3VqSGyEiXYd56DYo_nyNkOsG2KcjsJF5hVYUyEIVRcpIJXkOaHCl64kAqo0r7frBHe4YOTiBimXNyJhnb-kTa",
        description: "Không gian yên tĩnh, nội thất cao cấp và ấm cúng.", amenities: ["wifi", "ac"], extraImages: [], bookedDates: []
      },
      {
        id: 7, name: "Deluxe Apt 402", rating: "4.85", categories: ["studio"], price: 1600000, maxGuests: 3, floor: 4, area: 55, bedrooms: 1, bathrooms: 1,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuATQPz2mo3g7IFm3kNWxGZZ5ysxXQ6pAeXKnifY7jUEYG_dWQ5-jOeRzdE4hBHyY2vRbbIQIFGJ1W-r1IeoQtTYoOc6m6i7GekiIUAuwLh8OTX2hsBzzEIhi-3Tzyz68iWTRZH_oIZvvebwhycyh8G1VpfbQLdFvLYYPu4G-w37LtO9PHaxWytINbe7oGBH3zO_rlvOhj5PGSCqHvfvIDvU9UDBxYtVWNK0sHFVIQek4B0khANAevi9bF0soBR-DPnrRqHMhcwH0eVg",
        description: "Căn hộ đầy đủ tiện nghi bếp, phù hợp cho những chuyến lưu trú dài ngày.", amenities: ["wifi", "ac", "kitchen", "parking"], extraImages: [], bookedDates: []
      },
      {
        id: 8, name: "Poolside Villa", rating: "4.97", categories: ["pool"], price: 3200000, maxGuests: 6, floor: 1, area: 120, bedrooms: 2, bathrooms: 2,
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBByu7G41I0avvzGpjMnUCNIA-mJrfZngqLWA-fzUZ3pu1Ls3bqRoKZAfetePw7skfZdV_21sQ5ZQcmtYl36S3e_rM_c1dp5DYejGPMXAnAC1pvnvlas2afdFD-2HcpFer51mDcnwY6sO7NIGJcUJdqdRm7F6OKqOJ_BW36BQdJo3ZlTifuGJC4mVJXpPEpygha1ULAteMaqFQM2BN6ZcQl9mpEb_W0hCG56-2YEC4WJJmxSmF5CZGbITvpKfCUQmwYCyuafAw5XsLb",
        description: "Villa ngay cạnh hồ bơi, view trực diện mặt nước trong xanh.", amenities: ["wifi", "ac", "pool", "parking"], extraImages: [], bookedDates: []
      }
    ];
    localStorage.setItem('homer_rooms', JSON.stringify(defaultListings));
  }

  // 2. Init Default Users
  let users = JSON.parse(localStorage.getItem('homer_users') || '[]');
  const defaultAccounts = [
    { email: 'admin@homer.com', password: '123456', name: 'Nguyễn Admin', role: 'admin' },
    { email: 'manager@homer.com', password: '123456', name: 'Nguyễn Quản Lý', role: 'quanly' }
  ];
  let usersUpdated = false;
  defaultAccounts.forEach(acc => {
    if (!users.some(u => u.email === acc.email)) {
      users.push(acc);
      usersUpdated = true;
    }
  });
  if (usersUpdated) localStorage.setItem('homer_users', JSON.stringify(users));

  // 3. Init Default Room Types
  if (!localStorage.getItem('homer_room_types')) {
    const defaultTypes = [
      { name: "Căn hộ Studio", icon: "apartment" },
      { name: "Penthouse", icon: "domain" },
      { name: "View Hồ Bơi", icon: "pool" },
      { name: "View Sân Vườn", icon: "yard" },
      { name: "Phòng Gia Đình", icon: "family_restroom" }
    ];
    localStorage.setItem('homer_room_types', JSON.stringify(defaultTypes));
  }

  // 4. Init Default Coupons
  if (!localStorage.getItem('homer_coupons')) {
    const defaultCoupons = [
      { code: "HOMER30", discount: 30, minPrice: 1000000, maxDiscount: 500000, limit: 100, startDate: "2026-01-01", endDate: "2026-12-31" },
      { code: "HOMER50", discount: 50, minPrice: 2000000, maxDiscount: 1000000, limit: 50, startDate: "2026-01-01", endDate: "2026-12-31" }
    ];
    localStorage.setItem('homer_coupons', JSON.stringify(defaultCoupons));
  }
};
