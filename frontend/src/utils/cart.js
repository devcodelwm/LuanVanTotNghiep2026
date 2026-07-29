const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getCartRoomId = (item) => (
  item?.canId ?? item?.can_homestay_id ?? item?.unitId ?? item?.id ?? null
);

export const getCartRoomLabel = (item) => {
  const rawName = String(item?.ten_loai || item?.name || 'Homestay').trim();
  const roomCode = String(item?.ten_can || '').trim();

  if (!rawName || !roomCode) return rawName || 'Homestay';

  return rawName
    .replace(new RegExp(`\\s*[-|]\\s*${escapeRegex(roomCode)}$`, 'i'), '')
    .trim();
};

export const getCheckoutRoomLabel = getCartRoomLabel;
