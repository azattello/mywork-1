// Единый формат телефона в приложении: префикс +7 и 10 цифр.
// Пользователь вводит 777-832-3232, в запросы уходит +77778323232.
// Логика совпадает с backend/src/utils/phone.js.

export const PHONE_PREFIX = '+7';
export const PHONE_LENGTH = 10;

// Оставляет только 10 цифр номера, убирая код страны (7 или 8) из вставленного текста.
export const toLocalDigits = (text) => {
  const digits = String(text || '').replace(/\D/g, '');
  return digits.length > PHONE_LENGTH ? digits.slice(-PHONE_LENGTH) : digits;
};

// Отображение: 777-832-3232
export const formatLocalPhone = (digits) => {
  const d = toLocalDigits(digits);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
};

// Формат для API: +77778323232. Возвращает '' если номер неполный.
export const toE164Phone = (digits) => {
  const d = toLocalDigits(digits);
  return d.length === PHONE_LENGTH ? `${PHONE_PREFIX}${d}` : '';
};

export const isValidLocalPhone = (digits) => toLocalDigits(digits).length === PHONE_LENGTH;
