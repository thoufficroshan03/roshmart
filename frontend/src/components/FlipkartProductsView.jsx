import { useState, useMemo, useEffect } from 'react';
import {
  Smartphone, Headphones, Shirt, Home, Sparkles, Trophy, Flame,
  LayoutGrid, List, ChevronDown, ChevronLeft, ChevronRight, Star,
  Heart, ShieldCheck, Truck, SlidersHorizontal, X, Tag, Clock,
  ShoppingCart, Zap, RotateCcw, BookOpen, ShoppingBasket, Package, MapPin, Navigation,
} from 'lucide-react';
import SmartImage from './SmartImage';
import ProductSpotlightStage from './ProductSpotlightStage';
import { inr, getDiscountPercent, formatReviews, getImageSrc } from '../utils/format';
import { getLocationShortLabel } from '../utils/location';

const STAGGER_DELAYS = [0, 35, 64, 86, 102, 116];

const CATEGORY_META = [
  { id: 'All', label: 'All Deals', icon: Sparkles },
  { id: 'Mobiles', label: 'Mobiles', icon: Smartphone },
  { id: 'Electronics', label: 'Electronics', icon: Headphones },
  { id: 'Fashion', label: 'Fashion', icon: Shirt },
  { id: 'Appliances', label: 'Appliances', icon: Flame },
  { id: 'Home & Kitchen', label: 'Home & Kitchen', icon: Home },
  { id: 'Beauty', label: 'Beauty', icon: Sparkles },
  { id: 'Sports', label: 'Sports', icon: Trophy },
  { id: 'Books', label: 'Books', icon: BookOpen },
  { id: 'Grocery', label: 'Grocery', icon: ShoppingBasket },
];

const HERO_BANNERS = [
  {
    id: 'mega',
    kicker: 'BIG SAVING DAYS • LIVE NOW',
    title: '54+ Top Products at Unbeatable Prices',
    subtitle: 'Mobiles, Laptops, Fashion, Appliances, Books & Grocery — Cash on Delivery Only.',
    cta: 'Shop Mobiles',
    category: 'Mobiles',
    theme: 'banner-blue',
    badge: 'UP TO 50% OFF',
  },
  {
    id: 'audio',
    kicker: 'TECH FEST SPECIALS',
    title: 'Upgrade Your Audio, Camera & Laptop Setup',
    subtitle: 'MacBook Air M3, Sony XM5, ROG Zephyrus, JBL & AirPods Pro with Free Delivery ₹499+.',
    cta: 'Explore Electronics',
    category: 'Electronics',
    theme: 'banner-indigo',
    badge: 'EXTRA SAVINGS',
  },
  {
    id: 'home',
    kicker: 'STYLE, HOME & DAILY ESSENTIALS',
    title: 'Everything You Need, Delivered Fast',
    subtitle: 'Nike, Adidas, LG AC, Dyson, Atomic Habits & more — 7-day easy replacement.',
    cta: 'Browse Fashion',
    category: 'Fashion',
    theme: 'banner-teal',
    badge: 'COD ONLY',
  },
];

const PRICE_PRESETS = [
  { label: 'Under ₹1,500', min: 0, max: 1500 },
  { label: '₹1,500 – ₹10K', min: 1500, max: 10000 },
  { label: '₹10K – ₹35K', min: 10000, max: 35000 },
  { label: 'Above ₹35K', min: 35000, max: 160000 },
];

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'popularity', label: 'Popularity' },
  { id: 'price_asc', label: 'Price -- Low to High' },
  { id: 'price_desc', label: 'Price -- High to Low' },
  { id: 'rating', label: 'Customer Rating' },
  { id: 'discount', label: 'Discount' },
];

function FilterAccordion({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`fk-accordion ${open ? 'open' : ''}`}>
      <button type="button" className="fk-acc-header" onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <ChevronDown size={16} className="fk-acc-chevron" />
      </button>
      <div className="fk-acc-body">
        <div className="fk-acc-inner">{children}</div>
      </div>
    </div>
  );
}

export default function FlipkartProductsView({
  products,
  loading,
  loadError,
  onRetry,
  query,
  onQueryChange,
  cart,
  onAddToCart,
  onUpdateQty,
  wishlist,
  onToggleWishlist,
  onSelectProduct,
  addedKey,
  selectedLocation,
  onOpenLocationPicker,
  t,
}) {
  const [category, setCategory] = useState('All');
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [maxPrice, setMaxPrice] = useState(160000);
  const [minPrice, setMinPrice] = useState(0);
  const [minRating, setMinRating] = useState(0);
  const [minDiscount, setMinDiscount] = useState(0);
  const [assuredOnly, setAssuredOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [viewMode, setViewMode] = useState('grid');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [countdown, setCountdown] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    if (bannerPaused) return;
    const id = setInterval(() => {
      setBannerIdx((i) => (i + 1) % HERO_BANNERS.length);
    }, 4800);
    return () => clearInterval(id);
  }, [bannerPaused]);

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown((s) => (s > 0 ? s - 1 : 5 * 3600 + 59 * 60));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileFiltersOpen]);

  const hours = String(Math.floor(countdown / 3600)).padStart(2, '0');
  const mins = String(Math.floor((countdown % 3600) / 60)).padStart(2, '0');
  const secs = String(countdown % 60).padStart(2, '0');

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand).filter(Boolean));
    return Array.from(set).sort();
  }, [products]);

  const toggleBrand = (brand) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const resetFilters = () => {
    setCategory('All');
    setSelectedBrands([]);
    setMinPrice(0);
    setMaxPrice(160000);
    setMinRating(0);
    setMinDiscount(0);
    setAssuredOnly(false);
    setInStockOnly(false);
    onQueryChange('');
    setSortBy('relevance');
  };

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    selectedBrands.length +
    (minPrice > 0 || maxPrice < 160000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (assuredOnly ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      const price = Number(p.price);
      if (price < minPrice || price > maxPrice) return false;
      if (minRating > 0 && Number(p.rating || 0) < minRating) return false;
      if (minDiscount > 0 && getDiscountPercent(p.price, p.original_price) < minDiscount) return false;
      if (assuredOnly && !p.is_assured) return false;
      if (inStockOnly && p.stock === 0) return false;
      if (
        q &&
        !`${p.name} ${p.brand || ''} ${p.category || ''} ${p.description || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'popularity') {
      sorted.sort((a, b) => (b.reviews_count || 0) - (a.reviews_count || 0));
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    } else if (sortBy === 'discount') {
      sorted.sort(
        (a, b) =>
          getDiscountPercent(b.price, b.original_price) -
          getDiscountPercent(a.price, a.original_price)
      );
    }
    return sorted;
  }, [
    products,
    category,
    selectedBrands,
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    assuredOnly,
    inStockOnly,
    query,
    sortBy,
  ]);

  const getQtyInCart = (id) => cart.find((i) => i.key === `product-${id}`)?.qty || 0;

  const renderFiltersContent = () => (
    <>
      <div className="fk-filter-top">
        <h3>{t.filters}</h3>
        {activeFilterCount > 0 && (
          <button type="button" className="fk-clear-btn" onClick={resetFilters}>
            {t.clearAll}
          </button>
        )}
      </div>

      <FilterAccordion title="CATEGORIES" defaultOpen={true}>
        <div className="fk-cat-list">
          {CATEGORY_META.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`fk-cat-option ${category === c.id ? 'active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              <span>{c.label}</span>
              <span className="fk-cat-count">
                {c.id === 'All'
                  ? products.length
                  : products.filter((p) => p.category === c.id).length}
              </span>
            </button>
          ))}
        </div>
      </FilterAccordion>

      <FilterAccordion title="PRICE" defaultOpen={true}>
        <div className="fk-price-presets">
          {PRICE_PRESETS.map((pr) => {
            const active = minPrice === pr.min && maxPrice === pr.max;
            return (
              <button
                type="button"
                key={pr.label}
                className={`fk-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  if (active) {
                    setMinPrice(0);
                    setMaxPrice(160000);
                  } else {
                    setMinPrice(pr.min);
                    setMaxPrice(pr.max);
                  }
                }}
              >
                {pr.label}
              </button>
            );
          })}
        </div>
        <div className="fk-range-wrap">
          <div className="fk-range-labels">
            <span>{inr(minPrice)}</span>
            <span>{maxPrice >= 160000 ? '₹1,60,000+' : inr(maxPrice)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={160000}
            step={1000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label="Maximum price"
          />
        </div>
      </FilterAccordion>

      <FilterAccordion title="BRAND" defaultOpen={false}>
        <div className="fk-check-list fk-brand-scroll">
          {brands.map((b) => (
            <label key={b} className="fk-check-row">
              <input
                type="checkbox"
                checked={selectedBrands.includes(b)}
                onChange={() => toggleBrand(b)}
              />
              <span>{b}</span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      <FilterAccordion title="CUSTOMER RATINGS" defaultOpen={true}>
        <div className="fk-check-list">
          {[4.5, 4, 3.5].map((r) => (
            <label key={r} className="fk-check-row">
              <input
                type="radio"
                name="rating-filter"
                checked={minRating === r}
                onChange={() => setMinRating(minRating === r ? 0 : r)}
              />
              <span>
                {r} <Star size={12} fill="currentColor" /> &amp; above
              </span>
            </label>
          ))}
          {minRating > 0 && (
            <button type="button" className="fk-inline-reset" onClick={() => setMinRating(0)}>
              Any rating
            </button>
          )}
        </div>
      </FilterAccordion>

      <FilterAccordion title="DISCOUNT" defaultOpen={false}>
        <div className="fk-check-list">
          {[10, 20, 30, 40].map((d) => (
            <label key={d} className="fk-check-row">
              <input
                type="radio"
                name="discount-filter"
                checked={minDiscount === d}
                onChange={() => setMinDiscount(minDiscount === d ? 0 : d)}
              />
              <span>{d}% or more</span>
            </label>
          ))}
          {minDiscount > 0 && (
            <button type="button" className="fk-inline-reset" onClick={() => setMinDiscount(0)}>
              Any discount
            </button>
          )}
        </div>
      </FilterAccordion>

      <FilterAccordion title="AVAILABILITY & ASSURED" defaultOpen={true}>
        <label className="fk-switch-row">
          <span>
            <ShieldCheck size={15} className="fk-assured-icon" /> RoshMart Assured
          </span>
          <input
            type="checkbox"
            checked={assuredOnly}
            onChange={(e) => setAssuredOnly(e.target.checked)}
          />
        </label>
        <label className="fk-switch-row">
          <span>Exclude Out of Stock</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
        </label>
      </FilterAccordion>
    </>
  );

  return (
    <div className="fk-page">
      {/* Delivery Location Bar */}
      <div className="rm-loc-bar">
        <button type="button" className="rm-loc-bar-main" onClick={onOpenLocationPicker}>
          <MapPin size={16} />
          <div>
            <strong>
              {selectedLocation
                ? `Delivering to ${getLocationShortLabel(selectedLocation)}`
                : 'Select your delivery location'}
            </strong>
            <span>
              {selectedLocation
                ? `${selectedLocation.label} • Nearby shops & fast COD delivery enabled`
                : 'Choose area or use current GPS location to see nearby stores'}
            </span>
          </div>
        </button>
        <button type="button" className="rm-loc-bar-btn" onClick={onOpenLocationPicker}>
          <Navigation size={14} /> {selectedLocation ? 'Change' : 'Set Location'}
        </button>
      </div>

      {/* Maison Petale-Inspired Editorial Depth Carousel Spotlight */}
      {!loading && products.length > 0 && !query.trim() && (
        <ProductSpotlightStage
          products={products}
          onSelectProduct={onSelectProduct}
          onScrollToCatalog={() => {
            document.getElementById('fk-catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {/* Category Icon Strip */}
      <div className="fk-cat-strip" id="fk-catalog-anchor">
        {CATEGORY_META.map((c) => {
          const Icon = c.icon;
          const active = category === c.id;
          return (
            <button
              type="button"
              key={c.id}
              className={`fk-cat-tile ${active ? 'active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              <span className="fk-cat-icon-box">
                <Icon size={20} />
              </span>
              <span className="fk-cat-tile-label">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Edge-to-Edge Layout: LEFT Filters Bar + Right Banner & Catalog */}
      <div className="fk-layout">
        <aside className="fk-sidebar" aria-label="Product Filters">
          {renderFiltersContent()}
        </aside>

        <section className="fk-main">
          {/* Smooth Sliding Hero Carousel */}
          <div
            className="fk-carousel-viewport"
            onMouseEnter={() => setBannerPaused(true)}
            onMouseLeave={() => setBannerPaused(false)}
          >
            <div
              className="fk-carousel-track"
              style={{ transform: `translate3d(-${bannerIdx * 100}%, 0, 0)` }}
            >
              {HERO_BANNERS.map((b) => (
                <div className={`fk-hero-banner ${b.theme}`} key={b.id}>
                  <div className="fk-banner-content">
                    <div className="fk-banner-meta">
                      <span className="fk-banner-kicker">{b.kicker}</span>
                      <span className="fk-timer-pill">
                        <Clock size={13} /> Ends in {hours}:{mins}:{secs}
                      </span>
                    </div>
                    <h1>{b.title}</h1>
                    <p>{b.subtitle}</p>
                    <div className="fk-banner-actions">
                      <button
                        type="button"
                        className="fk-banner-cta"
                        onClick={() => setCategory(b.category)}
                      >
                        {b.cta} <ChevronRight size={17} />
                      </button>
                      <span className="fk-banner-badge">
                        <Zap size={14} /> {b.badge}
                      </span>
                    </div>
                  </div>
                  <div className="fk-banner-orb" aria-hidden="true" />
                </div>
              ))}
            </div>

            <button
              type="button"
              className="fk-banner-arrow left"
              aria-label="Previous banner"
              onClick={() => setBannerIdx((i) => (i - 1 + HERO_BANNERS.length) % HERO_BANNERS.length)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="fk-banner-arrow right"
              aria-label="Next banner"
              onClick={() => setBannerIdx((i) => (i + 1) % HERO_BANNERS.length)}
            >
              <ChevronRight size={20} />
            </button>
            <div className="fk-banner-dots">
              {HERO_BANNERS.map((b, i) => (
                <button
                  type="button"
                  key={b.id}
                  aria-label={`Banner ${i + 1}`}
                  className={i === bannerIdx ? 'active' : ''}
                  onClick={() => setBannerIdx(i)}
                />
              ))}
            </div>
          </div>

          {/* Perks Row */}
          <div className="fk-perks-row">
            <div className="fk-perk"><Truck size={18} /> <span>Free Delivery ₹499+</span></div>
            <div className="fk-perk"><ShieldCheck size={18} /> <span>RoshMart Assured</span></div>
            <div className="fk-perk"><RotateCcw size={18} /> <span>7-Day Easy Returns</span></div>
            <div className="fk-perk"><Tag size={18} /> <span>COD Only (No Online Pay)</span></div>
          </div>

          {/* Sticky Sort & View Bar */}
          <div className="fk-toolbar">
            <div className="fk-toolbar-top">
              <h2 className="fk-results-title">
                {category === 'All' ? 'All Products' : category}
                <span> ({filtered.length} {filtered.length === 1 ? 'item' : 'items'})</span>
              </h2>
              <div className="fk-toolbar-controls">
                <button
                  type="button"
                  className="fk-mobile-filter-btn"
                  onClick={() => setMobileFiltersOpen(true)}
                >
                  <SlidersHorizontal size={16} /> {t.filters}
                  {activeFilterCount > 0 && <em>{activeFilterCount}</em>}
                </button>
                <div className="fk-view-toggle" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className={viewMode === 'grid' ? 'active' : ''}
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    type="button"
                    className={viewMode === 'list' ? 'active' : ''}
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                  >
                    <List size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="fk-sort-bar">
              <span className="fk-sort-label">{t.sortBy}</span>
              {SORT_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  className={`fk-sort-btn ${sortBy === opt.id ? 'active' : ''}`}
                  onClick={() => setSortBy(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(activeFilterCount > 0 || query.trim()) && (
              <div className="fk-active-chips">
                {query.trim() && (
                  <button type="button" onClick={() => onQueryChange('')}>
                    “{query.trim()}” <X size={12} />
                  </button>
                )}
                {category !== 'All' && (
                  <button type="button" onClick={() => setCategory('All')}>
                    {category} <X size={12} />
                  </button>
                )}
                {selectedBrands.map((b) => (
                  <button type="button" key={b} onClick={() => toggleBrand(b)}>
                    {b} <X size={12} />
                  </button>
                ))}
                {minRating > 0 && (
                  <button type="button" onClick={() => setMinRating(0)}>
                    {minRating}★ &amp; up <X size={12} />
                  </button>
                )}
                {minDiscount > 0 && (
                  <button type="button" onClick={() => setMinDiscount(0)}>
                    {minDiscount}%+ off <X size={12} />
                  </button>
                )}
                {assuredOnly && (
                  <button type="button" onClick={() => setAssuredOnly(false)}>
                    Assured <X size={12} />
                  </button>
                )}
                {inStockOnly && (
                  <button type="button" onClick={() => setInStockOnly(false)}>
                    In Stock <X size={12} />
                  </button>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <div className="fk-grid">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                <div className="fk-card skeleton-card" key={n} />
              ))}
            </div>
          ) : loadError ? (
            <div className="empty-state">
              <p>Could not reach the server. Check that Django is running, then retry.</p>
              <button type="button" className="btn btn-outline" onClick={onRetry}>Retry</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <h3>No matching products found</h3>
              <p>Try clearing a filter or searching for something else.</p>
              <button type="button" className="btn" onClick={resetFilters}>Reset All Filters</button>
            </div>
          ) : (
            <div className={viewMode === 'list' ? 'fk-list' : 'fk-grid'}>
              {filtered.map((p, idx) => {
                const discount = getDiscountPercent(p.price, p.original_price);
                const qty = getQtyInCart(p.id);
                const wished = wishlist.includes(p.id);
                const highlightsList = (p.highlights || '')
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 4);

                return (
                  <article
                    className={`fk-card ${viewMode === 'list' ? 'list' : ''}`}
                    style={{ animationDelay: `${STAGGER_DELAYS[Math.min(idx, STAGGER_DELAYS.length - 1)]}ms` }}
                    key={p.id}
                  >
                    <div className="fk-card-media" onClick={() => onSelectProduct(p)}>
                      {p.badge && <span className="fk-badge">{p.badge}</span>}
                      <button
                        type="button"
                        className={`fk-wish-btn ${wished ? 'active' : ''}`}
                        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(p.id);
                        }}
                      >
                        <Heart size={16} fill={wished ? '#ef4444' : 'none'} />
                      </button>
                      <SmartImage
                        src={getImageSrc(p)}
                        alt={p.name}
                        className="fk-card-img"
                        fallbackKind="product"
                      />
                      <span className="fk-quick-view-hint">View Details</span>
                    </div>

                    <div className="fk-card-body">
                      <div className="fk-card-head">
                        {p.brand && <span className="fk-brand-tag">{p.brand}</span>}
                        {p.is_assured && (
                          <span className="fk-assured-pill">
                            <ShieldCheck size={12} /> Assured
                          </span>
                        )}
                      </div>

                      <h3 className="fk-title" onClick={() => onSelectProduct(p)}>
                        {p.name}
                      </h3>

                      <div className="fk-rating-row">
                        <span className="rating-pill">
                          {Number(p.rating || 4.3).toFixed(1)} <Star size={11} fill="white" />
                        </span>
                        <span className="fk-reviews">({formatReviews(p.reviews_count)})</span>
                      </div>

                      {viewMode === 'list' && highlightsList.length > 0 && (
                        <ul className="fk-highlights-inline">
                          {highlightsList.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      )}

                      <div className="fk-price-block">
                        <span className="fk-price">{inr(p.price)}</span>
                        {discount > 0 && (
                          <>
                            <span className="fk-mrp">{inr(p.original_price)}</span>
                            <span className="fk-off">{discount}% off</span>
                          </>
                        )}
                      </div>

                      {/* Always-Visible Stock Quantity */}
                      <div className={`stock-chip ${p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : 'in'}`}>
                        <Package size={12} />
                        {p.stock === 0
                          ? t.outOfStock
                          : p.stock <= 5
                            ? `Only ${p.stock} ${t.onlyLeft}`
                            : `${t.inStock}: ${p.stock} left`}
                      </div>

                      <div className="fk-delivery-line">
                        <span>{p.delivery_text || 'Free delivery by Tomorrow'}</span>
                      </div>

                      <div className="fk-card-actions">
                        {p.stock === 0 ? (
                          <button type="button" className="btn" disabled>{t.outOfStock}</button>
                        ) : qty > 0 ? (
                          <div className="fk-stepper">
                            <button type="button" onClick={() => onUpdateQty(`product-${p.id}`, -1)}>−</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => onUpdateQty(`product-${p.id}`, 1)}>+</button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn fk-add-btn"
                            onClick={() => onAddToCart(p, 'product')}
                          >
                            <ShoppingCart size={15} />
                            {addedKey === `product-${p.id}` ? 'Added ✓' : t.addToCart}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Mobile Filters Slide-up Drawer */}
      {mobileFiltersOpen && (
        <div className="modal-backdrop" onClick={() => setMobileFiltersOpen(false)}>
          <div className="fk-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="fk-drawer-close-row">
              <strong>{t.filters} &amp; Settings</strong>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
                <X size={20} />
              </button>
            </div>
            <div className="fk-drawer-scroll">{renderFiltersContent()}</div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
