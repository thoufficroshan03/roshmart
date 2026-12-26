import { useState, useMemo, useRef } from 'react';
import {
  MapPin, Star, Clock, Leaf, Sparkles, Tag, Heart,
  ArrowLeft, ChevronRight, ChevronLeft, SlidersHorizontal, Flame,
  ShoppingBag, Bike, Check, Navigation,
} from 'lucide-react';
import SmartImage from './SmartImage';
import FoodEditorialStage from './FoodEditorialStage';
import VoiceSearchBar from './VoiceSearchBar';
import { inr, formatReviews, getImageSrc } from '../utils/format';
import { getLocationShortLabel, matchNearbyRestaurant } from '../utils/location';

const STAGGER_DELAYS = [0, 40, 72, 96, 114, 128];

const CUISINES = [
  { id: 'All', label: 'All Foods', tag: '' },
  { id: 'Biryani', label: 'Biryani', tag: 'Biryani' },
  { id: 'South Indian', label: 'Dosa & Tiffin', tag: 'South Indian' },
  { id: 'Pizza', label: 'Pizza', tag: 'Pizza' },
  { id: 'Burgers', label: 'Burgers', tag: 'Burgers' },
  { id: 'North Indian', label: 'North Indian', tag: 'North Indian' },
  { id: 'Chinese', label: 'Chinese & Momos', tag: 'Chinese' },
];

const FOOD_SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'delivery', label: 'Delivery Time' },
  { id: 'rating', label: 'Rating' },
  { id: 'cost_asc', label: 'Cost: Low to High' },
  { id: 'cost_desc', label: 'Cost: High to Low' },
];

function VegIndicator({ isVeg }) {
  return (
    <span className={`veg-badge ${isVeg ? 'veg' : 'nonveg'}`} title={isVeg ? 'Pure Veg' : 'Non-Veg'}>
      <i />
    </span>
  );
}

export default function SwiggyRestaurantsView({
  restaurants,
  loading,
  loadError,
  onRetry,
  cart,
  onAddToCart,
  onUpdateQty,
  favoriteRestaurants,
  onToggleFavoriteRestaurant,
  favoriteDishes = [],
  onToggleFavoriteDish,
  onOpenCart,
  initialRestaurantId = null,
  onSelectRestaurant,
  onClearInitialRestaurant,
  selectedLocation = null,
  onOpenLocationPicker,
  foodQuery: controlledFoodQuery,
  onFoodQueryChange,
  language = 'en',
  onShowMsg,
}) {
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [localFoodQuery, setLocalFoodQuery] = useState('');
  const foodQuery = controlledFoodQuery !== undefined ? controlledFoodQuery : localFoodQuery;
  const setFoodQuery = onFoodQueryChange || setLocalFoodQuery;
  const [pureVegOnly, setPureVegOnly] = useState(false);
  const [fastDelivery, setFastDelivery] = useState(false);
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [activeRestaurantId, setActiveRestaurantId] = useState(initialRestaurantId);

  // Inside restaurant menu state
  const [menuQuery, setMenuQuery] = useState('');
  const [menuVegOnly, setMenuVegOnly] = useState(false);
  const [menuBestsellerOnly, setMenuBestsellerOnly] = useState(false);
  const [menuCategory, setMenuCategory] = useState('All');

  const spotlightRef = useRef(null);

  const activeRestaurant = useMemo(
    () => restaurants.find((r) => r.id === activeRestaurantId) || null,
    [restaurants, activeRestaurantId]
  );

  const cuisineThumbs = useMemo(() => {
    const byId = {};
    for (const c of CUISINES) {
      if (c.id === 'All') continue;
      const match = restaurants.find((r) =>
        (r.cuisine || '').toLowerCase().includes(c.tag.toLowerCase())
      );
      byId[c.id] = match ? getImageSrc(match) : null;
    }
    return byId;
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    const list = restaurants.filter((r) => {
      if (selectedCuisine !== 'All' && !(r.cuisine || '').toLowerCase().includes(selectedCuisine.toLowerCase())) {
        return false;
      }
      if (pureVegOnly && !r.is_pure_veg) return false;
      if (fastDelivery && Number(r.delivery_time_mins || 30) > 25) return false;
      if (topRatedOnly && Number(r.rating || 0) < 4.5) return false;
      if (offersOnly && !r.offer_text) return false;
      if (q) {
        const hay = `${r.name} ${r.cuisine} ${r.location} ${(r.menu_items || []).map((m) => m.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list].map((r) => ({
      ...r,
      _nearby: matchNearbyRestaurant(r.location, selectedLocation),
    }));
    if (sortBy === 'delivery') {
      sorted.sort((a, b) => Number(a.delivery_time_mins || 30) - Number(b.delivery_time_mins || 30));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    } else if (sortBy === 'cost_asc') {
      sorted.sort((a, b) => Number(a.cost_for_two || 0) - Number(b.cost_for_two || 0));
    } else if (sortBy === 'cost_desc') {
      sorted.sort((a, b) => Number(b.cost_for_two || 0) - Number(a.cost_for_two || 0));
    } else if (selectedLocation) {
      sorted.sort((a, b) => b._nearby.score - a._nearby.score || Number(b.rating || 0) - Number(a.rating || 0));
    }
    return sorted;
  }, [restaurants, selectedCuisine, pureVegOnly, fastDelivery, topRatedOnly, offersOnly, foodQuery, sortBy, selectedLocation]);

  const nearbyCount = useMemo(
    () => filteredRestaurants.filter((r) => r._nearby?.isNearby).length,
    [filteredRestaurants]
  );

  const openRestaurant = (r) => {
    setActiveRestaurantId(r.id);
    onSelectRestaurant?.(r.id);
    setMenuQuery('');
    setMenuVegOnly(false);
    setMenuBestsellerOnly(false);
    setMenuCategory('All');
    window.scrollTo(0, 0);
  };

  const getQty = (id) => cart.find((i) => i.key === `menu-${id}`)?.qty || 0;

  const foodCartItems = cart.filter((i) => i.type === 'menu');
  const foodCartCount = foodCartItems.reduce((sum, i) => sum + i.qty, 0);
  const foodCartTotal = foodCartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const totalDishCount = useMemo(
    () => restaurants.reduce((sum, r) => sum + (r.menu_items?.length || 0), 0),
    [restaurants]
  );

  const fastestMins = useMemo(() => {
    if (restaurants.length === 0) return null;
    return Math.min(...restaurants.map((r) => Number(r.delivery_time_mins || 30)));
  }, [restaurants]);

  const scrollSpotlight = (dir) => {
    if (!spotlightRef.current) return;
    spotlightRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  // If refreshing directly on a restaurant URL before data arrives, show menu skeleton (never flash homepage!).
  if (activeRestaurantId && !activeRestaurant && loading) {
    return (
      <div className="sw-menu-page">
        <div className="skeleton-card" style={{ minHeight: '260px', borderRadius: '22px', marginBottom: '1rem' }} />
        <div className="skeleton-card" style={{ minHeight: '120px', borderRadius: '16px', marginBottom: '0.8rem' }} />
        <div className="skeleton-card" style={{ minHeight: '120px', borderRadius: '16px' }} />
      </div>
    );
  }

  // --- RESTAURANT MENU DETAIL VIEW ---
  if (activeRestaurant) {
    const r = activeRestaurant;
    const allItems = r.menu_items || [];
    const menuCats = ['All', ...Array.from(new Set(allItems.map((m) => m.category || 'Main Course')))];
    const mq = menuQuery.trim().toLowerCase();

    const filteredItems = allItems.filter((m) => {
      if (menuCategory !== 'All' && (m.category || 'Main Course') !== menuCategory) return false;
      if (menuVegOnly && !m.is_veg) return false;
      if (menuBestsellerOnly && !m.is_bestseller) return false;
      if (mq && !`${m.name} ${m.description || ''} ${m.category || ''}`.toLowerCase().includes(mq)) {
        return false;
      }
      return true;
    });

    const grouped = filteredItems.reduce((acc, item) => {
      const cat = item.category || 'Recommended';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});

    return (
      <div className="sw-menu-page">
        <button
          type="button"
          className="sw-back-btn"
          onClick={() => {
            setActiveRestaurantId(null);
            onClearInitialRestaurant?.();
          }}
        >
          <ArrowLeft size={18} /> All Restaurants
        </button>

        {/* Hero Restaurant Cover */}
        <div className="sw-menu-hero">
          <SmartImage
            src={getImageSrc(r)}
            alt={r.name}
            className="sw-menu-hero-img"
            fallbackKind="food"
            loading="eager"
          />
          <div className="sw-menu-hero-scrim" />
          <div className="sw-menu-hero-content">
            <div className="sw-hero-tags">
              {r.is_pure_veg && <span className="sw-pure-veg-pill"><Leaf size={12} /> PURE VEG</span>}
              {r.is_promoted && <span className="sw-promoted-pill">TOP PICK</span>}
              <span className="sw-eta-pill"><Bike size={13} /> {r.delivery_time_label}</span>
            </div>
            <h1>{r.name}</h1>
            <p className="sw-cuisine-line">{r.cuisine}</p>
            <div className="sw-meta-strip">
              <span><MapPin size={14} /> {r.location} ({r.distance_km} km)</span>
              <span>•</span>
              <span>{inr(r.cost_for_two)} for two</span>
            </div>
          </div>

          <div className="sw-rating-card">
            <div className="sw-rating-score">
              <Star size={15} fill="white" /> {Number(r.rating).toFixed(1)}
            </div>
            <div className="sw-rating-sub">{formatReviews(r.reviews_count)} ratings</div>
          </div>
        </div>

        {/* Offers Strip */}
        <div className="sw-deals-strip">
          {r.offer_text && (
            <div className="sw-deal-card">
              <Tag size={18} />
              <div>
                <strong>{r.offer_text}</strong>
                <span>Use auto-applied promo at checkout</span>
              </div>
            </div>
          )}
          <div className="sw-deal-card">
            <Sparkles size={18} />
            <div>
              <strong>Cash on Delivery Available</strong>
              <span>Pay seamlessly when your meal arrives hot</span>
            </div>
          </div>
          <div className="sw-deal-card">
            <Clock size={18} />
            <div>
              <strong>Freshly Prepared</strong>
              <span>Estimated arrival in {r.delivery_time_label}</span>
            </div>
          </div>
        </div>

        {/* Sticky Menu Controls */}
        <div className="sw-menu-controls">
          <VoiceSearchBar
            className="sw-menu-search"
            placeholder={`Search in ${r.name}...`}
            ariaLabel={`Search dishes in ${r.name}`}
            value={menuQuery}
            onChange={setMenuQuery}
            language={language}
            onNotify={onShowMsg}
          />
          <div className="sw-menu-toggles">
            <button
              type="button"
              className={`sw-filter-pill veg ${menuVegOnly ? 'active' : ''}`}
              onClick={() => setMenuVegOnly((v) => !v)}
            >
              <Leaf size={14} /> Veg Only
            </button>
            <button
              type="button"
              className={`sw-filter-pill bestseller ${menuBestsellerOnly ? 'active' : ''}`}
              onClick={() => setMenuBestsellerOnly((v) => !v)}
            >
              <Flame size={14} /> Bestsellers
            </button>
          </div>
        </div>

        {/* Category Jump Tabs */}
        <div className="sw-menu-cats">
          {menuCats.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`sw-cat-tab ${menuCategory === cat ? 'active' : ''}`}
              onClick={() => setMenuCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Sections */}
        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <h3>No dishes match your filter</h3>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setMenuQuery('');
                setMenuVegOnly(false);
                setMenuBestsellerOnly(false);
                setMenuCategory('All');
              }}
            >
              Show Full Menu
            </button>
          </div>
        ) : (
          Object.entries(grouped).map(([catName, items]) => (
            <section className="sw-menu-section" key={catName}>
              <h3 className="sw-menu-sec-title">
                {catName} <span>({items.length})</span>
              </h3>
              <div className="sw-dish-list">
                {items.map((m, idx) => {
                  const qty = getQty(m.id);
                  return (
                    <article
                      className="sw-dish-card"
                      style={{ animationDelay: `${STAGGER_DELAYS[Math.min(idx, STAGGER_DELAYS.length - 1)]}ms` }}
                      key={m.id}
                    >
                      <div className="sw-dish-info">
                        <div className="sw-dish-badges">
                          <VegIndicator isVeg={m.is_veg} />
                          {m.is_bestseller && (
                            <span className="sw-bestseller-tag">
                              <Flame size={12} /> Bestseller
                            </span>
                          )}
                          <button
                            type="button"
                            className={`sw-dish-wish-btn ${favoriteDishes.includes(m.id) ? 'active' : ''}`}
                            aria-label={favoriteDishes.includes(m.id) ? 'Remove dish from wishlist' : 'Save dish to wishlist'}
                            onClick={() => onToggleFavoriteDish?.(m.id)}
                          >
                            <Heart size={15} fill={favoriteDishes.includes(m.id) ? '#ef4444' : 'none'} />
                            <span>{favoriteDishes.includes(m.id) ? 'Saved' : 'Save'}</span>
                          </button>
                        </div>
                        <h4>{m.name}</h4>
                        <div className="sw-dish-price-row">
                          <strong>{inr(m.price)}</strong>
                          {m.original_price && Number(m.original_price) > Number(m.price) && (
                            <span className="fk-mrp">{inr(m.original_price)}</span>
                          )}
                        </div>
                        <div className="sw-dish-rating">
                          <Star size={12} fill="#15803d" color="#15803d" />
                          <strong>{Number(m.rating || 4.4).toFixed(1)}</strong>
                          <span>({formatReviews(m.reviews_count)})</span>
                        </div>
                        {m.description && <p className="sw-dish-desc">{m.description}</p>}
                      </div>

                      <div className="sw-dish-media">
                        <SmartImage
                          src={getImageSrc(m) || getImageSrc(r)}
                          alt={m.name}
                          className="sw-dish-img"
                          fallbackKind="food"
                        />
                        <div className="sw-add-wrap">
                          {qty > 0 ? (
                            <div className="sw-stepper">
                              <button type="button" onClick={() => onUpdateQty(`menu-${m.id}`, -1)}>−</button>
                              <span>{qty}</span>
                              <button type="button" onClick={() => onUpdateQty(`menu-${m.id}`, 1)}>+</button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="sw-add-btn"
                              onClick={() => onAddToCart({ ...m, restaurantName: r.name }, 'menu')}
                            >
                              ADD
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {/* Swiggy-style Floating Bottom Cart Pill */}
        {foodCartCount > 0 && (
          <button type="button" className="sw-floating-cart" onClick={onOpenCart}>
            <div className="sw-fc-left">
              <ShoppingBag size={18} />
              <span>
                <strong>{foodCartCount} {foodCartCount === 1 ? 'item' : 'items'}</strong> | {inr(foodCartTotal)}
              </span>
            </div>
            <div className="sw-fc-right">
              VIEW CART <ChevronRight size={17} />
            </div>
          </button>
        )}
      </div>
    );
  }

  // --- RESTAURANTS DISCOVERY VIEW ---
  const spotlights = restaurants.filter((r) => r.is_promoted || Number(r.rating) >= 4.5);

  return (
    <div className="sw-page">
      {/* Delivery Location & Nearby Kitchens Bar */}
      <div className="rm-loc-bar food">
        <button type="button" className="rm-loc-bar-main" onClick={onOpenLocationPicker}>
          <MapPin size={16} />
          <div>
            <strong>
              {selectedLocation
                ? `Delivering food to ${getLocationShortLabel(selectedLocation)}`
                : 'Select location to see nearby restaurants'}
            </strong>
            <span>
              {selectedLocation
                ? nearbyCount > 0
                  ? `${nearbyCount} nearby ${nearbyCount === 1 ? 'kitchen' : 'kitchens'} matched in ${selectedLocation.city || selectedLocation.area}`
                  : `Showing top kitchens delivering to ${selectedLocation.label}`
                : 'Use current GPS location or choose an area'}
            </span>
          </div>
        </button>
        <button type="button" className="rm-loc-bar-btn" onClick={onOpenLocationPicker}>
          <Navigation size={14} /> {selectedLocation ? 'Change' : 'Set Location'}
        </button>
      </div>

      {/* Baan-Inspired 3-Scene Animated Food Editorial Showcase */}
      <FoodEditorialStage
        restaurants={restaurants}
        foodQuery={foodQuery}
        onFoodQueryChange={setFoodQuery}
        totalDishCount={totalDishCount}
        fastestMins={fastestMins}
        onExploreMenu={() => {
          document.getElementById('sw-food-catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* "What's on your mind?" Visual Cuisine Carousel */}
      <section className="sw-section" id="sw-food-catalog">
        <div className="sw-sec-head">
          <h2>What’s on your mind?</h2>
        </div>
        <div className="sw-cuisine-strip">
          {CUISINES.map((c) => {
            const active = selectedCuisine === c.id;
            return (
              <button
                type="button"
                key={c.id}
                className={`sw-cuisine-tile ${active ? 'active' : ''}`}
                onClick={() => setSelectedCuisine(c.id)}
              >
                <div className="sw-cuisine-circle">
                  {c.id === 'All' ? (
                    <Sparkles size={26} />
                  ) : (
                    <SmartImage
                      src={cuisineThumbs[c.id]}
                      alt={c.label}
                      className="sw-cuisine-img"
                      fallbackKind="food"
                    />
                  )}
                </div>
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top Brands Horizontal Spotlight */}
      {spotlights.length > 0 && !foodQuery.trim() && (
        <section className="sw-section">
          <div className="sw-sec-head">
            <h2>Top picks near you</h2>
            <div className="sw-scroll-btns">
              <button type="button" onClick={() => scrollSpotlight(-1)} aria-label="Scroll left">
                <ChevronLeft size={18} />
              </button>
              <button type="button" onClick={() => scrollSpotlight(1)} aria-label="Scroll right">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="sw-spotlight-row" ref={spotlightRef}>
            {spotlights.map((r) => (
              <div className="sw-spot-card" key={r.id} onClick={() => openRestaurant(r)}>
                <div className="sw-spot-media">
                  <SmartImage src={getImageSrc(r)} alt={r.name} className="sw-spot-img" fallbackKind="food" />
                  <div className="sw-card-scrim" />
                  {r.offer_text && <span className="sw-offer-ribbon">{r.offer_text}</span>}
                </div>
                <div className="sw-spot-body">
                  <strong>{r.name}</strong>
                  <div className="sw-spot-meta">
                    <span className="rating-pill small">
                      {Number(r.rating).toFixed(1)} <Star size={10} fill="white" />
                    </span>
                    <span>• {r.delivery_time_label}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Swiggy/Zomato Filter & Sort Pills Bar */}
      <div className="sw-filter-bar">
        <span className="sw-filter-label"><SlidersHorizontal size={14} /> Filters</span>
        <select
          className="sw-sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort restaurants"
        >
          {FOOD_SORT_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>Sort: {o.label}</option>
          ))}
        </select>
        <button
          type="button"
          className={`sw-filter-pill veg ${pureVegOnly ? 'active' : ''}`}
          onClick={() => setPureVegOnly((v) => !v)}
        >
          <Leaf size={14} /> Pure Veg {pureVegOnly && <Check size={13} />}
        </button>
        <button
          type="button"
          className={`sw-filter-pill ${fastDelivery ? 'active' : ''}`}
          onClick={() => setFastDelivery((v) => !v)}
        >
          <Clock size={14} /> Fast Delivery (&le;25m)
        </button>
        <button
          type="button"
          className={`sw-filter-pill ${topRatedOnly ? 'active' : ''}`}
          onClick={() => setTopRatedOnly((v) => !v)}
        >
          <Star size={14} /> Ratings 4.5+
        </button>
        <button
          type="button"
          className={`sw-filter-pill ${offersOnly ? 'active' : ''}`}
          onClick={() => setOffersOnly((v) => !v)}
        >
          <Tag size={14} /> Great Offers
        </button>
      </div>

      {/* Restaurants Grid */}
      <section className="sw-section">
        <div className="sw-sec-head">
          <h2>
            {selectedLocation && nearbyCount > 0
              ? `Nearby shops & kitchens in ${getLocationShortLabel(selectedLocation)}`
              : selectedCuisine === 'All'
                ? 'Restaurants with online food delivery'
                : `${selectedCuisine} Restaurants`}
            <span className="sw-count"> ({filteredRestaurants.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="sw-grid">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <div className="sw-rest-card skeleton-card" key={n} />
            ))}
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <p>Could not reach the server. Check that Django is running, then retry.</p>
            <button type="button" className="btn btn-outline" onClick={onRetry}>Retry</button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="empty-state">
            <h3>No restaurants match your filters</h3>
            <p>Try resetting filters or clearing your search to explore all kitchens.</p>
            <button
              type="button"
              className="btn sw-btn-primary"
              onClick={() => {
                setSelectedCuisine('All');
                setFoodQuery('');
                setPureVegOnly(false);
                setFastDelivery(false);
                setTopRatedOnly(false);
                setOffersOnly(false);
                setSortBy('relevance');
              }}
            >
              Show All Restaurants
            </button>
          </div>
        ) : (
          <div className="sw-grid">
            {filteredRestaurants.map((r, idx) => {
              const fav = favoriteRestaurants.includes(r.id);
              const bestsellers = (r.menu_items || []).filter((m) => m.is_bestseller).length;
              return (
                <article
                  className="sw-rest-card"
                  style={{ animationDelay: `${STAGGER_DELAYS[Math.min(idx, STAGGER_DELAYS.length - 1)]}ms` }}
                  key={r.id}
                  onClick={() => openRestaurant(r)}
                >
                  <div className="sw-rest-media">
                    <SmartImage
                      src={getImageSrc(r)}
                      alt={r.name}
                      className="sw-rest-img"
                      fallbackKind="food"
                    />
                    <div className="sw-card-scrim" />
                    <button
                      type="button"
                      className={`sw-fav-btn ${fav ? 'active' : ''}`}
                      aria-label={fav ? 'Remove favorite' : 'Favorite restaurant'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavoriteRestaurant(r.id);
                      }}
                    >
                      <Heart size={16} fill={fav ? '#ef4444' : 'rgba(0,0,0,0.35)'} color="white" />
                    </button>
                    {r._nearby?.isNearby && (
                      <span className="sw-nearby-pill"><MapPin size={11} /> {r._nearby.badge}</span>
                    )}
                    {r.is_pure_veg && !r._nearby?.isNearby && (
                      <span className="sw-card-veg-pill"><Leaf size={11} /> Pure Veg</span>
                    )}
                    {r.offer_text && <span className="sw-offer-ribbon">{r.offer_text}</span>}
                  </div>

                  <div className="sw-rest-body">
                    <div className="sw-rest-top">
                      <h3>{r.name}</h3>
                      <span className="rating-pill">
                        {Number(r.rating).toFixed(1)} <Star size={11} fill="white" />
                      </span>
                    </div>
                    <div className="sw-rest-meta">
                      <span><Clock size={13} /> {r.delivery_time_label}</span>
                      <span>•</span>
                      <span>{r.distance_km} km</span>
                      <span>•</span>
                      <span>{inr(r.cost_for_two)} for two</span>
                    </div>
                    <p className="sw-rest-cuisine">{r.cuisine}</p>
                    <div className="sw-rest-footer">
                      <span className="sw-rest-loc"><MapPin size={12} /> {r.location}</span>
                      <span className="sw-view-menu">
                        {bestsellers > 0 ? `${bestsellers} Bestsellers` : 'View Menu'} <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {foodCartCount > 0 && (
        <button type="button" className="sw-floating-cart" onClick={onOpenCart}>
          <div className="sw-fc-left">
            <ShoppingBag size={18} />
            <span>
              <strong>{foodCartCount} {foodCartCount === 1 ? 'item' : 'items'}</strong> | {inr(foodCartTotal)}
            </span>
          </div>
          <div className="sw-fc-right">
            VIEW CART <ChevronRight size={17} />
          </div>
        </button>
      )}
    </div>
  );
}
