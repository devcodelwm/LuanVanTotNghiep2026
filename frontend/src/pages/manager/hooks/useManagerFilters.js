import { useMemo, useState } from 'react';

const useManagerFilters = ({ rooms, roomTypes, holidays, bookings, coupons, reviews }) => {
  const [roomQuery, setRoomQuery] = useState('');
  const [typeQuery, setTypeQuery] = useState('');
  const [holidayQuery, setHolidayQuery] = useState('');
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [couponQuery, setCouponQuery] = useState('');
  const [reviewQuery, setReviewQuery] = useState('');
  const [reviewStarFilter, setReviewStarFilter] = useState('all');
  const [reviewImageFilter, setReviewImageFilter] = useState('all');

  const filteredRooms = useMemo(() => rooms.filter((room) => {
    const typeName = roomTypes.find((type) => type.id === room.loai_homestay_id)?.name || '';
    const query = roomQuery.toLowerCase();
    return String(room.ten_can || '').toLowerCase().includes(query) || typeName.toLowerCase().includes(query);
  }), [roomQuery, roomTypes, rooms]);

  const filteredTypes = useMemo(
    () => roomTypes.filter((type) => type.name.toLowerCase().includes(typeQuery.toLowerCase())),
    [roomTypes, typeQuery]
  );

  const filteredHolidays = useMemo(
    () => holidays.filter((holiday) => holiday.ten_ngay_le.toLowerCase().includes(holidayQuery.toLowerCase())),
    [holidayQuery, holidays]
  );

  const filteredBookings = useMemo(() => bookings.filter((booking) => {
    const roomCodes = (booking.chi_tiet_don_dat || []).map((detail) => detail.ten_can).join(', ');
    const query = bookingQuery.toLowerCase();
    const matchesQuery = [booking.customerName, booking.customerPhone, booking.phone, booking.so_dien_thoai, booking.code, booking.userEmail, roomCodes]
      .some((value) => String(value || '').toLowerCase().includes(query));
    return matchesQuery && (bookingStatusFilter === 'all' || booking.status === bookingStatusFilter);
  }), [bookingQuery, bookingStatusFilter, bookings]);

  const filteredCoupons = useMemo(
    () => coupons.filter((coupon) => coupon.code.toLowerCase().includes(couponQuery.toLowerCase())),
    [couponQuery, coupons]
  );

  const filteredReviews = useMemo(() => reviews.filter((review) => {
    const query = reviewQuery.toLowerCase();
    const matchesQuery = [review.name, review.bookingCode, review.comment]
      .some((value) => String(value || '').toLowerCase().includes(query));
    const matchesStars = reviewStarFilter === 'all' || String(review.stars) === String(reviewStarFilter);
    const hasImage = Boolean((review.images && review.images.length > 0) || review.image);
    const matchesImage = reviewImageFilter === 'all'
      || (reviewImageFilter === 'yes' ? hasImage : !hasImage);
    return matchesQuery && matchesStars && matchesImage;
  }), [reviewImageFilter, reviewQuery, reviewStarFilter, reviews]);

  return {
    roomQuery, setRoomQuery, typeQuery, setTypeQuery, holidayQuery, setHolidayQuery,
    bookingQuery, setBookingQuery, bookingStatusFilter, setBookingStatusFilter,
    couponQuery, setCouponQuery, reviewQuery, setReviewQuery,
    reviewStarFilter, setReviewStarFilter, reviewImageFilter, setReviewImageFilter,
    filteredRooms, filteredTypes, filteredHolidays, filteredBookings, filteredCoupons, filteredReviews
  };
};

export default useManagerFilters;
