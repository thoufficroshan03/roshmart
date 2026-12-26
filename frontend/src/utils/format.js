export const BASE_URL = (import.meta.env.VITE_API_URL || 'https://roshmart.onrender.com').replace(/\/+$/, '');
export const API_URL = `${BASE_URL}/api`;
export const MAX_ITEM_QTY = 50;
export const FREE_DELIVERY_THRESHOLD = 499;
export const FLAT_DELIVERY_CHARGE = 40;
export const GST_RATE = 0.05;

export const inr = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const calcBill = (items) => {
  const subtotal = items.reduce((sum, i) => sum + Number(i.price) * Number(i.qty), 0);
  const deliveryCharge = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : FLAT_DELIVERY_CHARGE;
  const gstAmount = Number((subtotal * GST_RATE).toFixed(2));
  const total = Number((subtotal + deliveryCharge + gstAmount).toFixed(2));
  return { subtotal, deliveryCharge, gstAmount, total };
};

export const getDiscountPercent = (price, originalPrice) => {
  const p = Number(price);
  const mrp = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(mrp) || mrp <= p || mrp <= 0) return 0;
  return Math.round(((mrp - p) / mrp) * 100);
};

export const formatReviews = (count) => {
  const n = Number(count || 0);
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}K+`;
  }
  return n.toLocaleString('en-IN');
};

export const getImageSrc = (item) => {
  const img = item?.image || item?.image_url || '';
  if (!img) return null;
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  return `${BASE_URL}${img.startsWith('/') ? '' : '/'}${img}`;
};

export const getUserStorageKey = (owner, key) => {
  const safeOwner = (owner || '').trim().toLowerCase() || '__guest__';
  return `roshmart_u_${safeOwner}_${key}`;
};

export const loadSavedCart = (owner = '') => {
  try {
    const raw =
      localStorage.getItem(getUserStorageKey(owner, 'cart')) ??
      (owner ? null : localStorage.getItem('cart'));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) =>
        i &&
        typeof i.key === 'string' &&
        (i.type === 'product' || i.type === 'menu') &&
        Number.isFinite(Number(i.price)) &&
        Number.isInteger(i.qty) &&
        i.qty > 0
    );
  } catch {
    return [];
  }
};

export const loadWishlist = (storageKey = 'wishlist', owner = '') => {
  try {
    const raw =
      localStorage.getItem(getUserStorageKey(owner, storageKey)) ??
      (owner ? null : localStorage.getItem(storageKey));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const loadUserLocation = (owner = '') => {
  try {
    const raw =
      localStorage.getItem(getUserStorageKey(owner, 'location')) ??
      (owner ? null : localStorage.getItem('roshmart_selected_location_v1'));
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.label === 'string' && parsed.label.trim()) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return null;
};

export const loadUserAddress = (owner = '') => {
  try {
    return localStorage.getItem(getUserStorageKey(owner, 'address')) || '';
  } catch {
    return '';
  }
};

export const loadAccounts = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('accounts'));
    if (Array.isArray(parsed)) {
      return parsed.filter((a) => a && typeof a.username === 'string' && a.access);
    }
    // Migrate legacy single-account session automatically
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const refresh = localStorage.getItem('refresh');
    if (token && username) {
      return [{ username, access: token, refresh: refresh || '', email: '' }];
    }
    return [];
  } catch {
    return [];
  }
};

export const extractErrorMessage = (data, fallback) => {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (Array.isArray(data)) {
    for (const entry of data) {
      const msg = extractErrorMessage(entry, '');
      if (msg) return msg;
    }
    return fallback;
  }
  if (typeof data === 'object') {
    for (const val of Object.values(data)) {
      const msg = extractErrorMessage(val, '');
      if (msg) return msg;
    }
  }
  return fallback;
};