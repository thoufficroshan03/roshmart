import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  ShoppingCart, Store, Utensils, Package, User,
  Heart, CheckCircle2, Truck, Clock, MapPin, ShieldCheck,
  XCircle, Star, Banknote, ChevronRight, RotateCcw, LogOut, ChevronDown,
} from 'lucide-react';
import RoshMartLogo from './components/RoshMartLogo';
import FlipkartProductsView from './components/FlipkartProductsView';
import ProductDetailPage from './components/ProductDetailPage';
import SwiggyRestaurantsView from './components/SwiggyRestaurantsView';
import WishlistView from './components/WishlistView';
import ProfileView from './components/ProfileView';
import CartDrawer from './components/CartDrawer';
import ConfirmOrderModal from './components/ConfirmOrderModal';
import CancelOrderModal from './components/CancelOrderModal';
import ThankYouOverlay from './components/ThankYouOverlay';
import IntroSplash from './components/IntroSplash';
import WelcomeAuthView from './components/WelcomeAuthView';
import LocationPickerModal from './components/LocationPickerModal';
import VoiceSearchBar from './components/VoiceSearchBar';
import Footer from './components/Footer';
import {
  API_URL, MAX_ITEM_QTY, inr, loadSavedCart, loadWishlist, loadAccounts,
  extractErrorMessage, getUserStorageKey, loadUserLocation, loadUserAddress,
} from './utils/format';
import { getLocationShortLabel } from './utils/location';
import { useT } from './utils/i18n';
import './App.css';

let refreshPromise = null;
let onTokenRefreshed = null;

// An expired access token is renewed once with the refresh token, then the request is retried.
axios.interceptors.response.use(undefined, async (error) => {
  const req = error.config;
  const url = req?.url || '';
  const isAuthEndpoint =
    url.endsWith('/token/refresh/') || url.endsWith('/login/') || url.endsWith('/register/');
  const refresh = localStorage.getItem('refresh');
  if (error.response?.status !== 401 || !refresh || !req || req._retried || isAuthEndpoint) {
    throw error;
  }
  req._retried = true;
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/token/refresh/`, { refresh })
      .then((res) => res.data.access)
      .finally(() => {
        refreshPromise = null;
      });
  }
  const newAccess = await refreshPromise.catch(() => {
    throw error;
  });
  localStorage.setItem('token', newAccess);
  onTokenRefreshed?.(newAccess);
  req.headers = req.headers || {};
  req.headers.Authorization = `Bearer ${newAccess}`;
  return axios(req);
});

function OrderCardFeedback({ order, onSubmit, t }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(order.feedback_rating || 5);
  const [comment, setComment] = useState(order.feedback_comment || '');
  const [saving, setSaving] = useState(false);

  if (order.feedback_rating && !open) {
    return (
      <div className="order-fb-saved">
        <div className="order-fb-stars">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} size={14} fill={s <= order.feedback_rating ? '#f59e0b' : 'none'} color={s <= order.feedback_rating ? '#f59e0b' : '#cbd5e1'} />
          ))}
          <strong>{order.feedback_rating}/5</strong>
        </div>
        {order.feedback_comment && <span>“{order.feedback_comment}”</span>}
        <button type="button" className="link-btn" onClick={() => setOpen(true)}>Edit</button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-outline order-fb-trigger" onClick={() => setOpen(true)}>
        <Star size={14} /> {t.rateOrder}
      </button>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const ok = await onSubmit(order.id, rating, comment);
    if (ok) setOpen(false);
    setSaving(false);
  };

  return (
    <form className="order-fb-form" onSubmit={handleSave}>
      <div className="star-picker">
        {[1, 2, 3, 4, 5].map((s) => (
          <button type="button" key={s} onClick={() => setRating(s)} aria-label={`${s} star`}>
            <Star size={20} fill={s <= rating ? '#f59e0b' : 'none'} color={s <= rating ? '#f59e0b' : '#94a3b8'} />
          </button>
        ))}
        <span>{rating}/5</span>
      </div>
      <input
        className="input"
        type="text"
        placeholder="Quick feedback about this order..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <div className="empty-actions" style={{ justifyContent: 'flex-start' }}>
        <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : t.submitFeedback}</button>
        <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Close</button>
      </div>
    </form>
  );
}

function loadCatalogCache() {
  try {
    const raw = JSON.parse(sessionStorage.getItem('roshmart_catalog_cache_v1'));
    if (raw && Array.isArray(raw.products) && Array.isArray(raw.restaurants)) {
      return raw;
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

function saveCatalogCache(products, restaurants) {
  try {
    sessionStorage.setItem(
      'roshmart_catalog_cache_v1',
      JSON.stringify({ products, restaurants })
    );
  } catch {
    // ignore quota errors
  }
}

function hasEnteredApp() {
  try {
    return sessionStorage.getItem('roshmart_welcome_done') === '1';
  } catch {
    return false;
  }
}

function markEnteredApp() {
  try {
    sessionStorage.setItem('roshmart_welcome_done', '1');
  } catch {
    // ignore storage errors
  }
}

function clearEnteredApp() {
  try {
    sessionStorage.removeItem('roshmart_welcome_done');
  } catch {
    // ignore storage errors
  }
}

function parseHashRoute() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').trim();
  const entered = hasEnteredApp();
  if (!raw || raw === 'welcome') {
    return { tab: 'welcome', productId: null, restaurantId: null, isRoot: true };
  }
  const [segment, idStr] = raw.split('/');
  const parsedId = Number(idStr);
  const hasId = Number.isInteger(parsedId) && parsedId > 0;
  if (segment === 'product' && hasId) {
    return { tab: 'product-detail', productId: parsedId, restaurantId: null, isRoot: false };
  }
  if (segment === 'restaurant' && hasId) {
    return { tab: 'restaurants', productId: null, restaurantId: parsedId, isRoot: false };
  }
  if (segment === 'products' && !entered) {
    return { tab: 'welcome', productId: null, restaurantId: null, isRoot: true };
  }
  if (['products', 'restaurants', 'wishlist', 'orders', 'profile', 'auth'].includes(segment)) {
    return { tab: segment, productId: null, restaurantId: null, isRoot: false };
  }
  return { tab: 'welcome', productId: null, restaurantId: null, isRoot: true };
}

function buildHashRoute(tab, productId, restaurantId) {
  if (tab === 'product-detail' && productId) return `#/product/${productId}`;
  if (tab === 'restaurants' && restaurantId) return `#/restaurant/${restaurantId}`;
  return `#/${tab}`;
}

export default function App() {
  const [showIntro, setShowIntro] = useState(() => {
    // Show the smooth RoshMart intro when opening root, #/welcome, or refreshing on Shop,
    // while keeping every other inner page opening directly with zero flash.
    const route = parseHashRoute();
    return route.isRoot || route.tab === 'welcome' || route.tab === 'products';
  });
  const [tab, setTab] = useState(() => parseHashRoute().tab);
  const [selectedProductId, setSelectedProductId] = useState(() => parseHashRoute().productId);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(() => parseHashRoute().restaurantId);
  const [orderFilter, setOrderFilter] = useState('all');
  const [products, setProducts] = useState(() => loadCatalogCache()?.products || []);
  const [restaurants, setRestaurants] = useState(() => loadCatalogCache()?.restaurants || []);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(() => parseHashRoute().tab === 'orders' && Boolean(localStorage.getItem('token')));
  const [ordersError, setOrdersError] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const initialOwner = localStorage.getItem('token') ? (localStorage.getItem('username') || '') : '';
  const [storageOwner, setStorageOwner] = useState(initialOwner);
  const [userProfile, setUserProfile] = useState(null);
  const [cart, setCart] = useState(() => loadSavedCart(initialOwner));
  const [wishlist, setWishlist] = useState(() => loadWishlist('wishlist', initialOwner));
  const [favoriteRestaurants, setFavoriteRestaurants] = useState(() => loadWishlist('favRestaurants', initialOwner));
  const [favoriteDishes, setFavoriteDishes] = useState(() => loadWishlist('favDishes', initialOwner));
  const [accounts, setAccounts] = useState(loadAccounts);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(() => loadUserLocation(initialOwner));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [thankYouOrder, setThankYouOrder] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en');
  const [loading, setLoading] = useState(() => !loadCatalogCache());
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [foodQuery, setFoodQuery] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [wishlistQuery, setWishlistQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [addedKey, setAddedKey] = useState('');
  const [leaving, setLeaving] = useState([]);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [msg, setMsg] = useState({ text: '', error: false, show: false });
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [address, setAddress] = useState(() => loadUserAddress(initialOwner));

  const t = useT(language);
  const toastTimer = useRef();
  const addedTimer = useRef();
  const removeTimers = useRef([]);
  const navRef = useRef(null);
  const pillRef = useRef(null);

  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalDishCount = restaurants.reduce((sum, r) => sum + (r.menu_items?.length || 0), 0);
  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('accounts', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', tab === 'restaurants' ? '#1b1116' : theme === 'dark' ? '#090f1d' : '#0b1936');
    }
  }, [tab, theme]);

  useEffect(() => {
    onTokenRefreshed = (newToken) => {
      setToken(newToken);
      setAccounts((prev) =>
        prev.map((a) => (a.username === localStorage.getItem('username') ? { ...a, access: newToken } : a))
      );
    };
    return () => {
      onTokenRefreshed = null;
    };
  }, []);

  useEffect(() => {
    const timers = removeTimers.current;
    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(addedTimer.current);
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(getUserStorageKey(storageOwner, 'cart'), JSON.stringify(cart));
  }, [cart, storageOwner]);

  useEffect(() => {
    localStorage.setItem(getUserStorageKey(storageOwner, 'wishlist'), JSON.stringify(wishlist));
  }, [wishlist, storageOwner]);

  useEffect(() => {
    localStorage.setItem(getUserStorageKey(storageOwner, 'favRestaurants'), JSON.stringify(favoriteRestaurants));
  }, [favoriteRestaurants, storageOwner]);

  useEffect(() => {
    localStorage.setItem(getUserStorageKey(storageOwner, 'favDishes'), JSON.stringify(favoriteDishes));
  }, [favoriteDishes, storageOwner]);

  useEffect(() => {
    const locKey = getUserStorageKey(storageOwner, 'location');
    if (selectedLocation?.label) {
      localStorage.setItem(locKey, JSON.stringify(selectedLocation));
    } else {
      localStorage.removeItem(locKey);
    }
  }, [selectedLocation, storageOwner]);

  useEffect(() => {
    localStorage.setItem(getUserStorageKey(storageOwner, 'address'), address);
  }, [address, storageOwner]);

  // Keep URL hash synced immediately via replaceState/hash so refresh ALWAYS opens the exact same page.
  useEffect(() => {
    const nextHash = buildHashRoute(tab, selectedProductId, selectedRestaurantId);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [tab, selectedProductId, selectedRestaurantId]);

  useEffect(() => {
    const onHashChange = () => {
      const route = parseHashRoute();
      setTab(route.tab);
      setSelectedProductId(route.productId);
      setSelectedRestaurantId(route.restaurantId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem('roshmart_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
    setShowIntro(false);
  }, []);

  const showMsg = useCallback((text, error = false) => {
    clearTimeout(toastTimer.current);
    setMsg({ text, error, show: true });
    toastTimer.current = setTimeout(() => setMsg((m) => ({ ...m, show: false })), 3000);
  }, []);

  const handleSelectLocation = useCallback(
    (loc) => {
      setSelectedLocation(loc);
      if (loc?.fullAddress) {
        setAddress(loc.fullAddress);
      }
      if (loc?.label) {
        showMsg(`Delivery location set to ${getLocationShortLabel(loc)}.`);
      }
    },
    [showMsg]
  );

  const loadOwnerState = useCallback((owner) => {
    setStorageOwner(owner);
    setCart(loadSavedCart(owner));
    setWishlist(loadWishlist('wishlist', owner));
    setFavoriteRestaurants(loadWishlist('favRestaurants', owner));
    setFavoriteDishes(loadWishlist('favDishes', owner));
    setSelectedLocation(loadUserLocation(owner));
    setAddress(loadUserAddress(owner));
  }, []);

  const activateAccount = useCallback((acc) => {
    localStorage.setItem('token', acc.access);
    localStorage.setItem('refresh', acc.refresh || '');
    localStorage.setItem('username', acc.username);
    setToken(acc.access);
    setUsername(acc.username);
    setUserProfile(null);
    setOrders([]);
    setOrdersError(false);
    setSavedAddresses([]);
    loadOwnerState(acc.username);
  }, [loadOwnerState]);

  const handleLogout = useCallback(
    (notify = true, targetUser = username) => {
      setAccounts((prev) => {
        const remaining = prev.filter((a) => a.username !== targetUser);
        if (targetUser === username) {
          if (remaining.length > 0) {
            activateAccount(remaining[0]);
            if (notify) showMsg(`Switched to ${remaining[0].username}.`);
          } else {
            localStorage.removeItem('token');
            localStorage.removeItem('refresh');
            localStorage.removeItem('username');
            setToken('');
            setUsername('');
            setUserProfile(null);
            setOrders([]);
            setSavedAddresses([]);
            loadOwnerState('');
            clearEnteredApp();
            setTab('welcome');
            if (notify) showMsg('Logged out. Your details remain saved for next sign in.');
          }
        } else if (notify) {
          showMsg(`Removed account ${targetUser}.`);
        }
        return remaining;
      });
    },
    [username, activateAccount, loadOwnerState, showMsg]
  );

  const switchAccount = useCallback(
    (targetUsername) => {
      const target = accounts.find((a) => a.username === targetUsername);
      if (!target) return;
      activateAccount(target);
      showMsg(`Switched to @${target.username}`);
      setTab('products');
    },
    [accounts, activateAccount, showMsg]
  );

  const fetchCatalog = useCallback(async () => {
    const [prodRes, restRes] = await Promise.all([
      axios.get(`${API_URL}/products/`),
      axios.get(`${API_URL}/restaurants/`),
    ]);
    return { products: prodRes.data, restaurants: restRes.data };
  }, []);

  const refreshCatalog = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) {
        setLoading(true);
        setLoadError(false);
      }
      try {
        const data = await fetchCatalog();
        setProducts(data.products);
        setRestaurants(data.restaurants);
        saveCatalogCache(data.products, data.restaurants);
        setLoadError(false);
      } catch (err) {
        console.error('Error loading catalog:', err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    },
    [fetchCatalog]
  );

  const fetchOrdersData = useCallback(async () => {
    const res = await axios.get(`${API_URL}/orders/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  }, [token]);

  const refreshOrders = useCallback(async () => {
    if (!token) return;
    setOrdersLoading(true);
    setOrdersError(false);
    try {
      const data = await fetchOrdersData();
      setOrders(data);
    } catch (err) {
      console.error('Error loading orders:', err);
      if (err.response?.status === 401) {
        handleLogout(false);
        setTab('auth');
        showMsg('Session expired. Please login again.', true);
      } else {
        setOrdersError(true);
      }
    } finally {
      setOrdersLoading(false);
    }
  }, [token, fetchOrdersData, handleLogout, showMsg]);

  useLayoutEffect(() => {
    const move = () => {
      const nav = navRef.current;
      const pill = pillRef.current;
      if (!nav || !pill) return;
      const active = nav.querySelector('.active');
      pill.style.opacity = active ? 1 : 0;
      if (!active) return;
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    move();
    window.addEventListener('resize', move);
    return () => window.removeEventListener('resize', move);
  }, [tab, token, totalItems, wishlist.length, favoriteRestaurants.length, favoriteDishes.length, language]);

  useEffect(() => {
    let cancelled = false;
    fetchCatalog()
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setRestaurants(data.restaurants);
        saveCatalogCache(data.products, data.restaurants);
        setLoadError(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error loading catalog:', err);
        setLoadError((prev) => (products.length === 0 ? true : prev));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchCatalog, products.length]);

  // Preload user's saved addresses & theme/language preferences on login
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      axios.get(`${API_URL}/profile/`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API_URL}/addresses/`, { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(([pRes, aRes]) => {
        if (cancelled) return;
        setUserProfile(pRes.data);
        if (pRes.data.theme) setTheme(pRes.data.theme);
        if (pRes.data.language) setLanguage(pRes.data.language);
        if (pRes.data.email || pRes.data.first_name) {
          setAccounts((prev) =>
            prev.map((a) =>
              a.username === pRes.data.username
                ? { ...a, email: pRes.data.email || a.email || '' }
                : a
            )
          );
        }
        setSavedAddresses(aRes.data);
        const def = aRes.data.find((a) => a.is_default) || aRes.data[0];
        if (def) {
          const formatted = `${def.address_line}${def.city ? `, ${def.city}` : ''}${def.pincode ? ` - ${def.pincode}` : ''}`;
          setAddress((prev) => (prev.trim() ? prev : formatted));
          setSelectedLocation((prev) =>
            prev?.label
              ? prev
              : {
                label: def.city || def.label,
                area: def.address_line.split(',')[0].trim() || def.label,
                city: def.city || '',
                pincode: def.pincode || '',
                fullAddress: formatted,
                isCurrent: false,
              }
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token || tab !== 'orders') return;
    let cancelled = false;
    fetchOrdersData()
      .then((data) => {
        if (cancelled) return;
        setOrders(data);
        setOrdersError(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error loading orders:', err);
        if (err.response?.status === 401) {
          handleLogout(false);
          setTab('auth');
          showMsg('Session expired. Please login again.', true);
        } else {
          setOrdersError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tab, fetchOrdersData, handleLogout, showMsg]);

  const getMaxQty = (item) => {
    if (item.type === 'product') {
      const itemId = Number(item.id ?? item.key.split('-')[1]);
      const prod = products.find((p) => p.id === itemId);
      if (prod) return Math.min(MAX_ITEM_QTY, prod.stock);
    }
    return MAX_ITEM_QTY;
  };

  const addToCart = (item, type) => {
    const key = `${type}-${item.id}`;
    const existing = cart.find((i) => i.key === key);
    const maxAllowed = type === 'product' ? Math.min(MAX_ITEM_QTY, item.stock) : MAX_ITEM_QTY;
    if (maxAllowed <= 0) {
      showMsg(`${item.name} is out of stock.`, true);
      return;
    }
    if (existing && existing.qty >= maxAllowed) {
      showMsg(
        type === 'product' && item.stock < MAX_ITEM_QTY
          ? `Only ${item.stock} left of ${item.name}.`
          : `You can order at most ${MAX_ITEM_QTY} of ${item.name}.`,
        true
      );
      return;
    }
    setCart((prev) => {
      const found = prev.find((i) => i.key === key);
      if (found) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, id: item.id, name: item.name, price: Number(item.price), qty: 1, type }];
    });
    clearTimeout(addedTimer.current);
    setAddedKey(key);
    addedTimer.current = setTimeout(() => setAddedKey(''), 1200);
    showMsg(`${item.name} added to cart!`);
  };

  const updateQty = (key, delta) => {
    if (leaving.includes(key)) return;
    const current = cart.find((i) => i.key === key);
    if (!current) return;
    if (delta > 0) {
      const maxAllowed = getMaxQty(current);
      if (current.qty >= maxAllowed) {
        showMsg(
          current.type === 'product' && maxAllowed < MAX_ITEM_QTY
            ? `Only ${maxAllowed} left of ${current.name}.`
            : `You can order at most ${MAX_ITEM_QTY} of ${current.name}.`,
          true
        );
        return;
      }
    }
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeItem = (key) => {
    if (leaving.includes(key)) return;
    setLeaving((l) => [...l, key]);
    const id = setTimeout(() => {
      setCart((prev) => prev.filter((i) => i.key !== key));
      setLeaving((l) => l.filter((k) => k !== key));
      showMsg('Item removed from cart.');
    }, 180);
    removeTimers.current.push(id);
  };

  const clearCart = () => {
    removeTimers.current.forEach(clearTimeout);
    removeTimers.current = [];
    setLeaving([]);
    setCart([]);
    showMsg('All items cleared from cart.');
  };

  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showMsg(exists ? 'Removed from wishlist.' : 'Saved to wishlist!');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const toggleFavoriteRestaurant = (restaurantId) => {
    setFavoriteRestaurants((prev) => {
      const exists = prev.includes(restaurantId);
      showMsg(exists ? 'Removed from food wishlist.' : 'Restaurant saved to wishlist!');
      return exists ? prev.filter((id) => id !== restaurantId) : [...prev, restaurantId];
    });
  };

  const toggleFavoriteDish = (dishId) => {
    setFavoriteDishes((prev) => {
      const exists = prev.includes(dishId);
      showMsg(exists ? 'Removed dish from wishlist.' : 'Dish saved to wishlist!');
      return exists ? prev.filter((id) => id !== dishId) : [...prev, dishId];
    });
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (isLogin) {
        const cleanUsername = form.username.trim();
        const res = await axios.post(`${API_URL}/login/`, {
          username: cleanUsername,
          password: form.password,
        });
        const newAcc = {
          username: cleanUsername,
          access: res.data.access,
          refresh: res.data.refresh,
          email: '',
        };
        setAccounts((prev) => [newAcc, ...prev.filter((a) => a.username !== cleanUsername)]);
        activateAccount(newAcc);
        markEnteredApp();
        setForm((prev) => ({ ...prev, password: '' }));
        setTab('products');
        showMsg(`Logged in as @${cleanUsername}!`);
      } else {
        await axios.post(`${API_URL}/register/`, {
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        showMsg('Account created! Now please login.');
        setIsLogin(true);
      }
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      const detail = !err.response
        ? 'Could not reach the server.'
        : status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : isLogin && (status === 400 || status === 401)
            ? 'Wrong username or password.'
            : extractErrorMessage(data, 'Something went wrong. Please try again.');
      showMsg(detail, true);
    } finally {
      setBusy(false);
    }
  };

  const requestPlaceOrder = () => {
    if (!token) {
      setCartDrawerOpen(false);
      showMsg('Please login first to place your order.', true);
      setTab('auth');
      return;
    }
    if (!address.trim()) {
      showMsg('Please enter delivery address.', true);
      return;
    }
    setConfirmOpen(true);
  };

  const placeOrder = async () => {
    const cleanAddress = address.trim();
    if (!cleanAddress) return;
    setPlacing(true);
    try {
      const res = await axios.post(
        `${API_URL}/orders/`,
        {
          address: cleanAddress,
          cart: cart.map((i) => ({
            type: i.type,
            id: Number(i.id ?? i.key.split('-')[1]),
            qty: i.qty,
          })),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart([]);
      setConfirmOpen(false);
      setCartDrawerOpen(false);
      setThankYouOrder(res.data);
      refreshCatalog();
    } catch (err) {
      setConfirmOpen(false);
      if (err.response?.status === 401) {
        setCartDrawerOpen(false);
        handleLogout(false);
        setTab('auth');
        showMsg('Session expired. Please login again.', true);
      } else {
        showMsg(
          extractErrorMessage(err.response?.data, 'Could not place order. Please try again.'),
          true
        );
      }
    } finally {
      setPlacing(false);
    }
  };

  const cancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const res = await axios.post(
        `${API_URL}/orders/${orderId}/cancel/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      setCancelTargetOrder(null);
      await refreshCatalog();
      const restored = res.data.restored_items || [];
      if (restored.length > 0) {
        const detail = restored.map((r) => `${r.name} (+${r.qty})`).join(', ');
        showMsg(`Order #${orderId} cancelled. Stock restored: ${detail}`);
      } else {
        showMsg(`Order #${orderId} cancelled.`);
      }
    } catch (err) {
      showMsg(extractErrorMessage(err.response?.data, 'Could not cancel order.'), true);
    } finally {
      setCancellingId(null);
    }
  };

  const submitOrderFeedback = async (orderId, rating, comment) => {
    try {
      const res = await axios.post(
        `${API_URL}/orders/${orderId}/feedback/`,
        { rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      showMsg('Thank you for your feedback!');
      return true;
    } catch (err) {
      showMsg(extractErrorMessage(err.response?.data, 'Could not save feedback.'), true);
      return false;
    }
  };

  const openProductPage = (product) => {
    setSelectedProductId(product.id);
    setTab('product-detail');
    window.scrollTo(0, 0);
  };

  const openOrderItemTarget = (line) => {
    if (line.item_type === 'menu') {
      const rest = restaurants.find((r) =>
        (r.menu_items || []).some((m) => (line.item_id ? m.id === line.item_id : m.name === line.name))
      );
      if (rest) {
        setSelectedRestaurantId(rest.id);
        setTab('restaurants');
        window.scrollTo(0, 0);
      } else {
        setSelectedRestaurantId(null);
        setTab('restaurants');
        showMsg(`Showing restaurants for ${line.name}.`);
      }
      return;
    }
    const prod = products.find((p) => (line.item_id ? p.id === line.item_id : p.name === line.name));
    if (prod) {
      openProductPage(prod);
    } else {
      showMsg(`Could not find product page for ${line.name}.`, true);
    }
  };

  const navigate = (nextTab) => {
    if (nextTab === 'cart') {
      setCartDrawerOpen(true);
      return;
    }
    if (nextTab === 'intro') {
      setShowIntro(true);
      return;
    }
    if (nextTab === 'orders' && token) {
      setOrdersLoading(true);
    }
    if (nextTab !== 'restaurants') {
      setSelectedRestaurantId(null);
    }
    setTab(nextTab);
    window.scrollTo(0, 0);
  };

  return (
    <div className={`app-shell ${tab === 'welcome' ? 'welcome-mode' : ''}`}>
      {tab !== 'welcome' && (
        <nav className={`navbar ${tab === 'restaurants' ? 'theme-food' : ''}`}>
        <div className="navbar-inner">
          <button type="button" className="brand" onClick={() => navigate('products')}>
            <RoshMartLogo size={34} className="brand-logo-svg" />
            <span>Rosh<em>Mart</em></span>
          </button>

          <button
            type="button"
            className="nav-location-btn"
            onClick={() => setLocationModalOpen(true)}
            aria-label="Select delivery location"
          >
            <MapPin size={15} />
            <span className="nav-loc-text">
              <em>Deliver to</em>
              <strong>{getLocationShortLabel(selectedLocation)}</strong>
            </span>
            <ChevronDown size={13} />
          </button>

          {(tab === 'products' || tab === 'product-detail' || tab === 'restaurants' || tab === 'orders' || tab === 'wishlist') && (
            <VoiceSearchBar
              className="nav-search"
              language={language}
              onNotify={showMsg}
              value={
                tab === 'restaurants'
                  ? foodQuery
                  : tab === 'orders'
                    ? orderQuery
                    : tab === 'wishlist'
                      ? wishlistQuery
                      : query
              }
              ariaLabel={
                tab === 'restaurants'
                  ? 'Search restaurants or dishes'
                  : tab === 'orders'
                    ? 'Search orders by ID, item, status, or address'
                    : tab === 'wishlist'
                      ? 'Search saved products, dishes, or restaurants'
                      : t.searchProducts
              }
              placeholder={
                tab === 'restaurants'
                  ? 'Search restaurants, biryani, dosa…'
                  : tab === 'orders'
                    ? 'Search orders by #, item, status…'
                    : tab === 'wishlist'
                      ? 'Search saved products, dishes…'
                      : t.searchProducts
              }
              onChange={(val) => {
                if (tab === 'restaurants') {
                  setFoodQuery(val);
                  if (selectedRestaurantId && val.trim()) {
                    setSelectedRestaurantId(null);
                  }
                } else if (tab === 'orders') {
                  setOrderQuery(val);
                } else if (tab === 'wishlist') {
                  setWishlistQuery(val);
                } else {
                  setQuery(val);
                  if (tab === 'product-detail') setTab('products');
                }
              }}
            />
          )}

          <div className="nav-links" ref={navRef}>
            <span className="nav-pill" ref={pillRef} />
            <button
              type="button"
              className={`nav-btn ${tab === 'products' || tab === 'product-detail' ? 'active' : ''}`}
              onClick={() => navigate('products')}
            >
              <Store size={17} /> <span>{t.shop}</span>
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'restaurants' ? 'active' : ''}`}
              onClick={() => navigate('restaurants')}
            >
              <Utensils size={17} /> <span>{t.food}</span>
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'wishlist' ? 'active' : ''}`}
              onClick={() => navigate('wishlist')}
            >
              <Heart size={17} />
              <span>{t.wishlist}</span>
              {wishlist.length + favoriteRestaurants.length + favoriteDishes.length > 0 && (
                <span className="cart-badge wish">
                  {wishlist.length + favoriteRestaurants.length + favoriteDishes.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="nav-btn"
              onClick={() => setCartDrawerOpen(true)}
            >
              <ShoppingCart size={17} />
              <span>{t.cart}</span>
              {totalItems > 0 && (
                <span className="cart-badge" key={totalItems}>{totalItems}</span>
              )}
            </button>
            {token ? (
              <>
                <button
                  type="button"
                  className={`nav-btn ${tab === 'orders' ? 'active' : ''}`}
                  onClick={() => navigate('orders')}
                >
                  <Package size={17} /> <span>{t.orders}</span>
                </button>
                <button
                  type="button"
                  className={`nav-btn ${tab === 'profile' ? 'active' : ''}`}
                  onClick={() => navigate('profile')}
                >
                  <User size={17} /> <span>{userProfile?.first_name || username}</span>
                </button>
                <button
                  type="button"
                  className="nav-btn nav-logout-btn"
                  onClick={() => handleLogout(true, username)}
                  aria-label="Log out"
                >
                  <LogOut size={16} /> <span>Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`nav-btn ${tab === 'auth' ? 'active' : ''}`}
                onClick={() => navigate('auth')}
              >
                <User size={17} /> <span>{t.login}</span>
              </button>
            )}
          </div>
        </div>
      </nav>
      )}

      <main className={`main-container ${tab === 'welcome' ? 'welcome-main' : ''}`}>
        <div role="status" className={`toast ${msg.show ? 'show' : ''} ${msg.error ? 'toast-error' : ''}`}>
          {msg.text}
        </div>

        <div className="page-transition" key={tab === 'product-detail' ? `pdp-${selectedProductId}` : tab}>
          {tab === 'welcome' && (
            <WelcomeAuthView
              isLogin={isLogin}
              onToggleMode={(loginMode) => setIsLogin(loginMode)}
              form={form}
              onFormChange={setForm}
              onSubmit={handleAuth}
              busy={busy}
              activeUsername={token ? username : ''}
              onContinueSignedIn={() => {
                markEnteredApp();
                navigate('products');
              }}
              onContinueGuest={() => {
                markEnteredApp();
                navigate('products');
              }}
              productCount={products.length}
              restaurantCount={restaurants.length}
              dishCount={totalDishCount}
              t={t}
            />
          )}

          {tab === 'products' && (
            <FlipkartProductsView
              products={products}
              loading={loading}
              loadError={loadError}
              onRetry={() => refreshCatalog(true)}
              query={query}
              onQueryChange={setQuery}
              cart={cart}
              onAddToCart={addToCart}
              onUpdateQty={updateQty}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSelectProduct={openProductPage}
              addedKey={addedKey}
              selectedLocation={selectedLocation}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
              t={t}
            />
          )}

          {tab === 'product-detail' && selectedProduct && (
            <ProductDetailPage
              product={selectedProduct}
              onBack={() => navigate('products')}
              cart={cart}
              onAddToCart={addToCart}
              onUpdateQty={updateQty}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onOpenCart={() => setCartDrawerOpen(true)}
              token={token}
              onGoLogin={() => navigate('auth')}
              onShowMsg={showMsg}
              onReviewAdded={() => refreshCatalog()}
              t={t}
            />
          )}

          {tab === 'restaurants' && (
            <SwiggyRestaurantsView
              key={selectedRestaurantId ? `rest-${selectedRestaurantId}` : 'rest-list'}
              restaurants={restaurants}
              loading={loading}
              loadError={loadError}
              onRetry={() => refreshCatalog(true)}
              cart={cart}
              onAddToCart={addToCart}
              onUpdateQty={updateQty}
              favoriteRestaurants={favoriteRestaurants}
              onToggleFavoriteRestaurant={toggleFavoriteRestaurant}
              favoriteDishes={favoriteDishes}
              onToggleFavoriteDish={toggleFavoriteDish}
              onOpenCart={() => setCartDrawerOpen(true)}
              initialRestaurantId={selectedRestaurantId}
              onSelectRestaurant={(id) => setSelectedRestaurantId(id)}
              onClearInitialRestaurant={() => setSelectedRestaurantId(null)}
              selectedLocation={selectedLocation}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
              foodQuery={foodQuery}
              onFoodQueryChange={setFoodQuery}
              language={language}
              onShowMsg={showMsg}
            />
          )}

          {tab === 'wishlist' && (
            <WishlistView
              products={products}
              restaurants={restaurants}
              wishlist={wishlist}
              favoriteRestaurants={favoriteRestaurants}
              favoriteDishes={favoriteDishes}
              onRemoveWishlist={toggleWishlist}
              onToggleFavoriteRestaurant={toggleFavoriteRestaurant}
              onToggleFavoriteDish={toggleFavoriteDish}
              onMoveProductToCart={(p) => {
                addToCart(p, 'product');
                setCartDrawerOpen(true);
              }}
              onAddDishToCart={(dish) => {
                addToCart(dish, 'menu');
                setCartDrawerOpen(true);
              }}
              onSelectProduct={openProductPage}
              onOpenRestaurant={(restaurantId) => {
                setSelectedRestaurantId(restaurantId);
                setTab('restaurants');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onExploreProducts={() => navigate('products')}
              onExploreFood={() => navigate('restaurants')}
              searchQuery={wishlistQuery}
              onSearchQueryChange={setWishlistQuery}
              t={t}
            />
          )}

          {tab === 'profile' && token && (
            <ProfileView
              token={token}
              username={username}
              accounts={accounts}
              onSwitchAccount={switchAccount}
              onAddAccount={() => {
                setIsLogin(true);
                setForm({ username: '', email: '', password: '' });
                setTab('auth');
              }}
              onRemoveAccount={(u) => handleLogout(true, u)}
              onLogout={() => handleLogout(true, username)}
              onSelectLocation={handleSelectLocation}
              onProfileUpdated={setUserProfile}
              theme={theme}
              onThemeChange={setTheme}
              language={language}
              onLanguageChange={setLanguage}
              onShowMsg={showMsg}
              onAddressesChanged={setSavedAddresses}
              onAccountDeleted={(deletedUser) => handleLogout(false, deletedUser)}
              t={t}
            />
          )}

          {tab === 'product-detail' && !selectedProduct && (
            <section className="empty-state">
              {loading ? (
                <p>Loading product details…</p>
              ) : (
                <>
                  <h3>Product not found</h3>
                  <button type="button" className="btn" onClick={() => navigate('products')}>
                    Back to Shop
                  </button>
                </>
              )}
            </section>
          )}

          {tab === 'profile' && !token && (
            <section className="empty-state">
              <h3>Please login to view your profile</h3>
              <button type="button" className="btn" onClick={() => navigate('auth')}>{t.login}</button>
            </section>
          )}

          {tab === 'orders' && !token && (
            <section className="empty-state">
              <h3>Please login to view your orders</h3>
              <button type="button" className="btn" onClick={() => navigate('auth')}>{t.login}</button>
            </section>
          )}

          {tab === 'orders' && token && (
            <section className="orders-page">
              <div className="orders-header">
                <div>
                  <h1>{t.myOrders}</h1>
                  <p>Track deliveries, cancel orders (auto-restores stock), and leave feedback</p>
                </div>
                <span className="wishlist-summary">
                  <Banknote size={14} /> {t.codOnly}
                </span>
              </div>

              {orders.length > 0 && !ordersLoading && !ordersError && (
                <div className="orders-filter-tabs" role="tablist" aria-label="Filter orders">
                  {[
                    { id: 'all', label: `All (${orders.length})` },
                    { id: 'active', label: `Active (${orders.filter((o) => o.status !== 'Cancelled').length})` },
                    { id: 'cancelled', label: `Cancelled (${orders.filter((o) => o.status === 'Cancelled').length})` },
                  ].map((ft) => (
                    <button
                      type="button"
                      key={ft.id}
                      className={orderFilter === ft.id ? 'active' : ''}
                      onClick={() => setOrderFilter(ft.id)}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
              )}

              {ordersLoading ? (
                <div className="orders-skeleton">
                  <div className="skeleton-card order-skel" />
                  <div className="skeleton-card order-skel" />
                </div>
              ) : ordersError ? (
                <div className="empty-state">
                  <p>Could not load your orders.</p>
                  <button type="button" className="btn btn-outline" onClick={refreshOrders}>Retry</button>
                </div>
              ) : orders.length === 0 ? (
                <div className="empty-state">
                  <Package size={44} />
                  <h3>No orders placed yet</h3>
                  <p>Explore amazing deals and delicious food to place your first order.</p>
                  <div className="empty-actions">
                    <button type="button" className="btn" onClick={() => navigate('products')}>{t.shop}</button>
                    <button type="button" className="btn sw-btn-primary" onClick={() => navigate('restaurants')}>{t.food}</button>
                  </div>
                </div>
              ) : (
                (() => {
                  const q = orderQuery.trim().toLowerCase();
                  const filteredOrders = orders
                    .filter((o) =>
                      orderFilter === 'all'
                        ? true
                        : orderFilter === 'cancelled'
                          ? o.status === 'Cancelled'
                          : o.status !== 'Cancelled'
                    )
                    .filter((o) => {
                      if (!q) return true;
                      const hay = [
                        `#${o.id}`,
                        String(o.id),
                        o.status || '',
                        o.address || '',
                        o.payment_method || '',
                        ...(o.items || []).map((i) => `${i.name} ${i.item_type || ''}`),
                      ]
                        .join(' ')
                        .toLowerCase();
                      return hay.includes(q);
                    });

                  if (filteredOrders.length === 0) {
                    return (
                      <div className="empty-state">
                        <Package size={40} />
                        <h3>No matching orders found</h3>
                        <p>Try searching a different order ID, product/food name, status, or address.</p>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => {
                            setOrderQuery('');
                            setOrderFilter('all');
                          }}
                        >
                          Clear Search &amp; Filters
                        </button>
                      </div>
                    );
                  }

                  return (
                <div className="orders-list">
                  {filteredOrders
                    .map((o) => {
                      const isCancelled = o.status === 'Cancelled';
                      return (
                        <article className={`order-card ${isCancelled ? 'cancelled' : ''}`} key={o.id}>
                          <div className="order-card-top">
                            <div>
                              <strong>Order #{o.id}</strong>
                              <span className="order-date">
                                <Clock size={13} />
                                {new Date(o.created_at).toLocaleString('en-IN', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </span>
                            </div>
                            <span className={`status-pill ${isCancelled ? 'cancelled' : ''}`}>
                              {isCancelled ? <XCircle size={14} /> : <CheckCircle2 size={14} />} {o.status}
                            </span>
                          </div>

                          {isCancelled && (
                            <div className="order-cancelled-banner">
                              <RotateCcw size={15} />
                              <span>
                                <strong>Order Cancelled</strong>
                                {o.cancelled_at
                                  ? ` on ${new Date(o.cancelled_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
                                  : ''}
                                {' '}— Click any item below to view its page or reorder.
                              </span>
                            </div>
                          )}

                          <div className="order-items-list">
                            {o.items.length === 0 ? (
                              <div className="order-line muted-text">
                                <span>Legacy order summary ({inr(o.total_price)})</span>
                              </div>
                            ) : (
                              o.items.map((i, k) => {
                                const isFood = i.item_type === 'menu';
                                return (
                                  <button
                                    type="button"
                                    className="order-line-btn"
                                    key={`${o.id}-${k}`}
                                    onClick={() => openOrderItemTarget(i)}
                                  >
                                    <span className={`order-type-icon ${isFood ? 'food' : 'product'}`}>
                                      {isFood ? <Utensils size={14} /> : <Store size={14} />}
                                    </span>
                                    <span className="order-line-name">
                                      <strong>{i.qty} × {i.name}</strong>
                                      <em>{isFood ? 'Food • View Restaurant Menu' : 'Product • View Product Page'}</em>
                                    </span>
                                    <span className="order-line-right">
                                      <strong>{inr(Number(i.price) * i.qty)}</strong>
                                      <ChevronRight size={15} />
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>

                          <div className="order-bill-mini">
                            <span>{t.subtotal}: <strong>{inr(Number(o.subtotal) > 0 ? o.subtotal : o.total_price)}</strong></span>
                            <span>{t.deliveryCharge}: <strong>{Number(o.delivery_charge) === 0 ? t.free : inr(o.delivery_charge)}</strong></span>
                            <span>{t.gst}: <strong>{inr(o.gst_amount || 0)}</strong></span>
                            <span className="grand">{t.grandTotal}: <strong>{inr(o.total_price)}</strong></span>
                          </div>

                          <div className="order-card-bottom">
                            <span className="order-address">
                              <MapPin size={14} /> {o.address}
                            </span>
                            {!isCancelled && (
                              <button
                                type="button"
                                className="btn btn-cancel-order"
                                disabled={cancellingId === o.id}
                                onClick={() => setCancelTargetOrder(o)}
                              >
                                <XCircle size={15} />
                                {cancellingId === o.id ? 'Cancelling…' : t.cancelOrder}
                              </button>
                            )}
                          </div>

                          {!isCancelled && (
                            <div className="order-progress">
                              <div className="progress-step done"><CheckCircle2 size={13} /> Placed</div>
                              <div className="progress-line done" />
                              <div className="progress-step done"><ShieldCheck size={13} /> Confirmed</div>
                              <div className="progress-line" />
                              <div className="progress-step"><Truck size={13} /> On the way</div>
                            </div>
                          )}

                          <OrderCardFeedback order={o} onSubmit={submitOrderFeedback} t={t} />
                        </article>
                      );
                    })}
                </div>
                  );
                })()
              )}
            </section>
          )}

          {tab === 'auth' && (
            <section className="auth-wrapper">
              <div className="auth-panel-left">
                <h2>{isLogin ? (token ? 'Add Another Account' : 'Welcome back!') : 'Join RoshMart'}</h2>
                <p>One platform for Flipkart-style shopping, Swiggy-fast food delivery &amp; multiple account switching.</p>
                <div className="auth-perks">
                  <div><ShieldCheck size={18} /> RoshMart Assured quality</div>
                  <div><Truck size={18} /> Free delivery above ₹499</div>
                  <div><Banknote size={18} /> Cash on Delivery Only</div>
                </div>
              </div>

              <div className="auth-box">
                <h2>{isLogin ? (token ? 'Sign In to Another Account' : t.login) : 'Create Account'}</h2>
                <p className="auth-sub">
                  {isLogin ? 'Enter your username and password' : 'Create an account to place orders'}
                </p>
                <form onSubmit={handleAuth}>
                  <input
                    className="input"
                    type="text"
                    placeholder="Username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="username"
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                  />
                  {!isLogin && (
                    <input
                      className="input"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="Email address"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  )}
                  <input
                    className="input"
                    type="password"
                    placeholder="Password"
                    minLength={isLogin ? undefined : 8}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    enterKeyHint="done"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button className="btn auth-submit" type="submit" disabled={busy}>
                    {busy ? 'Please wait…' : isLogin ? t.login : 'Create Account'}
                  </button>
                </form>
                <p className="auth-switch">
                  {isLogin ? 'New to RoshMart? ' : 'Already have an account? '}
                  <button type="button" className="link-btn" onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? 'Register now' : 'Login instead'}
                  </button>
                </p>
              </div>
            </section>
          )}
        </div>
      </main>

      {tab !== 'welcome' && <Footer onNavigate={navigate} />}

      <CartDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cart={cart}
        leaving={leaving}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
        address={address}
        onAddressChange={setAddress}
        onSelectLocation={handleSelectLocation}
        onShowMsg={showMsg}
        savedAddresses={savedAddresses}
        onPlaceOrder={requestPlaceOrder}
        placing={placing}
        isLoggedIn={Boolean(token)}
        onGoLogin={() => navigate('auth')}
        t={t}
      />

      <ConfirmOrderModal
        open={confirmOpen}
        cart={cart}
        address={address}
        placing={placing}
        onConfirm={placeOrder}
        onCancel={() => setConfirmOpen(false)}
        t={t}
      />

      <CancelOrderModal
        order={cancelTargetOrder}
        cancelling={Boolean(cancelTargetOrder && cancellingId === cancelTargetOrder.id)}
        onConfirm={cancelOrder}
        onClose={() => setCancelTargetOrder(null)}
      />

      <LocationPickerModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleSelectLocation}
        savedAddresses={savedAddresses}
      />

      <ThankYouOverlay
        order={thankYouOrder}
        onSubmitFeedback={submitOrderFeedback}
        onViewOrders={() => {
          setThankYouOrder(null);
          navigate('orders');
        }}
        onContinue={() => {
          setThankYouOrder(null);
          navigate('products');
        }}
        t={t}
      />

      {showIntro && <IntroSplash onDone={finishIntro} />}
    </div>
  );
}
