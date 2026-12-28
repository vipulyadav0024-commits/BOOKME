export const cn = (...classes) => classes.filter(Boolean).join(' ');

/** Amounts from the API are in paise. */
export const formatMoney = (paise = 0) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

export const formatPrice = (rupees = 0) => (Number(rupees) > 0 ? formatMoney(Number(rupees) * 100) : 'Free');

export const formatTime = (time24 = '') => {
  if (!time24) return '';
  const [h, m] = time24.split(':');
  const hour = parseInt(h, 10);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
};

export const parseDate = (dateKey) => new Date(`${dateKey}T00:00:00`);

export const toDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const todayKey = () => toDateKey(new Date());

export const formatDate = (dateKey, options = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  parseDate(dateKey).toLocaleDateString('en-IN', options);

export const formatDateLong = (dateKey) =>
  formatDate(dateKey, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'B';

export const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};
