import { useEffect, useMemo, useState } from 'react';
import { availabilityService, homestayCanService, homestayTypeService } from '../services';
import { toIsoDateString } from '../utils/date';

export const useCartAvailableRooms = ({
  enabled = true,
  checkIn,
  checkOut,
  typeFilter = '',
  cartItems = []
}) => {
  const [availableRooms, setAvailableRooms] = useState([]);
  const cartUnitIds = useMemo(() => (
    new Set(cartItems.map((item) => String(item.canId ?? item.can_homestay_id ?? '')))
  ), [cartItems]);

  useEffect(() => {
    let isCurrent = true;

    if (!enabled || !checkIn || !checkOut) {
      setAvailableRooms([]);
      return undefined;
    }

    const checkInIso = toIsoDateString(checkIn);
    const checkOutIso = toIsoDateString(checkOut);
    if (!checkInIso || !checkOutIso || checkInIso >= checkOutIso) {
      setAvailableRooms([]);
      return undefined;
    }

    const types = homestayTypeService.getLoaiHomestays();
    const typeById = new Map(types.map((type) => [String(type.id), type]));
    const candidates = homestayCanService.getAllCans()
      .filter((room) => (room.trang_thai || 'hoat_dong') === 'hoat_dong')
      .filter((room) => !typeFilter || String(room.loai_homestay_id) === String(typeFilter))
      .filter((room) => !cartUnitIds.has(String(room.id)))
      .flatMap((room) => {
        const type = typeById.get(String(room.loai_homestay_id));
        if (!type) return [];

        return [{
          id: room.id,
          ten_can: room.ten_can,
          typeId: type.id,
          typeName: type.name,
          price: type.price,
          image: room.image || type.image
        }];
      });

    setAvailableRooms([]);
    if (candidates.length === 0) return undefined;

    availabilityService.checkRoomAvailability({
      unitIds: candidates.map((room) => room.id),
      checkIn: checkInIso,
      checkOut: checkOutIso
    }).then((statuses) => {
      if (!isCurrent) return;
      setAvailableRooms(candidates.filter((room) => statuses[String(room.id)]?.status === 'available'));
    }).catch((error) => {
      if (!isCurrent) return;
      console.warn('Could not load current room availability:', error);

      // Keep the cart usable while offline, using the locally cached booking data.
      setAvailableRooms(candidates.filter((room) => (
        availabilityService.getAvailableRooms(room.typeId, checkInIso, checkOutIso)
          .some((availableRoom) => String(availableRoom.id) === String(room.id))
      )));
    });

    return () => {
      isCurrent = false;
    };
  }, [enabled, checkIn, checkOut, typeFilter, cartUnitIds]);

  return availableRooms;
};
