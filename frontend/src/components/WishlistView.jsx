import { useState, useMemo } from 'react';
import {
  Heart, ShoppingCart, Star, Trash2, Package, Store, Utensils,
  Clock, MapPin, ChevronRight, Leaf, Flame,
} from 'lucide-react';
import SmartImage from './SmartImage';
import { inr, getDiscountPercent, formatReviews, getImageSrc } from '../utils/format';

export default function WishlistView({
  products,
  restaurants = [],
  wishlist,
  favoriteRestaurants = [],
  favoriteDishes = [],
  onRemoveWishlist,
  onToggleFavoriteRestaurant,
  onToggleFavoriteDish,
  onMoveProductToCart,
  onAddDishToCart,
  onSelectProduct,
  onOpenRestaurant,
  onExploreProducts,
  onExploreFood,
  searchQuery = '',
  onSearchQueryChange,
  t,
}) {
  const [view, setView] = useState('all'); // 'all' | 'products' | 'food'
  const q = searchQuery.trim().toLowerCase();

  const wishedProducts = useMemo(
    () =>
      products
        .filter((p) => wishlist.includes(p.id))
        .filter((p) =>
          q
            ? `${p.name} ${p.brand || ''} ${p.category || ''} ${p.description || ''}`
                .toLowerCase()
                .includes(q)
            : true
        ),
    [products, wishlist, q]
  );

  const wishedRestaurants = useMemo(
    () =>
      restaurants
        .filter((r) => favoriteRestaurants.includes(r.id))
        .filter((r) =>
          q
            ? `${r.name} ${r.cuisine || ''} ${r.location || ''}`
                .toLowerCase()
                .includes(q)
            : true
        ),
    [restaurants, favoriteRestaurants, q]
  );

  const wishedDishes = useMemo(() => {
    const out = [];
    for (const r of restaurants) {
      for (const m of r.menu_items || []) {
        if (favoriteDishes.includes(m.id)) {
          if (
            !q ||
            `${m.name} ${m.category || ''} ${m.description || ''} ${r.name || ''}`
              .toLowerCase()
              .includes(q)
          ) {
            out.push({ dish: m, restaurant: r });
          }
        }
      }
    }
    return out;
  }, [restaurants, favoriteDishes, q]);

  const rawTotal = wishlist.length + favoriteDishes.length + favoriteRestaurants.length;
  const foodTotal = wishedDishes.length + wishedRestaurants.length;
  const grandTotal = wishedProducts.length + foodTotal;

  const showProducts = view === 'all' || view === 'products';
  const showFood = view === 'all' || view === 'food';

  return (
    <section className="wishlist-page">
      <div className="orders-header">
        <div>
          <h1><Heart size={24} fill="#ef4444" color="#ef4444" /> {t.myWishlist}</h1>
          <p>{wishedProducts.length} products • {wishedDishes.length} dishes • {wishedRestaurants.length} restaurants</p>
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="orders-filter-tabs" role="tablist" aria-label="Wishlist sections">
        <button type="button" className={view === 'all' ? 'active' : ''} onClick={() => setView('all')}>
          All ({grandTotal})
        </button>
        <button type="button" className={view === 'products' ? 'active' : ''} onClick={() => setView('products')}>
          <Store size={14} /> Products ({wishedProducts.length})
        </button>
        <button type="button" className={view === 'food' ? 'active food-tab' : 'food-tab'} onClick={() => setView('food')}>
          <Utensils size={14} /> Foods &amp; Restaurants ({foodTotal})
        </button>
      </div>

      {grandTotal === 0 ? (
        <div className="empty-state">
          <Heart size={48} color="#cbd5e1" />
          <h3>{rawTotal > 0 && q ? 'No saved items match your search' : 'Your wishlist is empty'}</h3>
          <p>
            {rawTotal > 0 && q
              ? `No saved products, dishes, or restaurants matched “${searchQuery.trim()}”.`
              : 'Tap the heart icon on any product, food dish, or restaurant to save it here.'}
          </p>
          <div className="empty-actions">
            {rawTotal > 0 && q ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onSearchQueryChange?.('')}
              >
                Clear Search
              </button>
            ) : (
              <>
                <button type="button" className="btn" onClick={onExploreProducts}>{t.shop}</button>
                <button type="button" className="btn sw-btn-primary" onClick={onExploreFood}>{t.food}</button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="wishlist-sections">
          {/* PRODUCTS SECTION */}
          {showProducts && (
            <div className="wish-section">
              <div className="wish-section-head">
                <h2><Store size={20} /> Saved Products <span>({wishedProducts.length})</span></h2>
                {wishedProducts.length === 0 && (
                  <button type="button" className="link-btn" onClick={onExploreProducts}>
                    Browse Products →
                  </button>
                )}
              </div>

              {wishedProducts.length === 0 ? (
                <div className="wish-empty-inline">No products saved yet. Tap ♥ on any product in Shop.</div>
              ) : (
                <div className="fk-grid">
                  {wishedProducts.map((p) => {
                    const discount = getDiscountPercent(p.price, p.original_price);
                    return (
                      <article className="fk-card" key={p.id}>
                        <div className="fk-card-media" onClick={() => onSelectProduct(p)}>
                          {p.badge && <span className="fk-badge">{p.badge}</span>}
                          <button
                            type="button"
                            className="fk-wish-btn active"
                            aria-label="Remove product from wishlist"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveWishlist(p.id);
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                          <SmartImage
                            src={getImageSrc(p)}
                            alt={p.name}
                            className="fk-card-img"
                            fallbackKind="product"
                          />
                        </div>
                        <div className="fk-card-body">
                          <span className="fk-brand-tag">{p.brand || p.category}</span>
                          <h3 className="fk-title" onClick={() => onSelectProduct(p)}>{p.name}</h3>
                          <div className="fk-rating-row">
                            <span className="rating-pill">
                              {Number(p.rating).toFixed(1)} <Star size={11} fill="white" />
                            </span>
                            <span className="fk-reviews">({formatReviews(p.reviews_count)})</span>
                          </div>
                          <div className="fk-price-block">
                            <span className="fk-price">{inr(p.price)}</span>
                            {discount > 0 && (
                              <>
                                <span className="fk-mrp">{inr(p.original_price)}</span>
                                <span className="fk-off">{discount}% off</span>
                              </>
                            )}
                          </div>
                          <div className={`stock-chip ${p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : 'in'}`}>
                            <Package size={12} />
                            {p.stock === 0 ? t.outOfStock : `${t.inStock}: ${p.stock}`}
                          </div>
                          <div className="fk-card-actions">
                            <button
                              type="button"
                              className="btn fk-add-btn"
                              disabled={p.stock === 0}
                              onClick={() => onMoveProductToCart(p)}
                            >
                              <ShoppingCart size={15} /> {p.stock === 0 ? t.outOfStock : t.moveToCart}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* FOODS & RESTAURANTS SECTION */}
          {showFood && (
            <div className="wish-section">
              <div className="wish-section-head food">
                <h2><Utensils size={20} /> Saved Foods &amp; Restaurants <span>({foodTotal})</span></h2>
                {foodTotal === 0 && (
                  <button type="button" className="link-btn" onClick={onExploreFood}>
                    Explore Food →
                  </button>
                )}
              </div>

              {foodTotal === 0 ? (
                <div className="wish-empty-inline">
                  No foods or restaurants saved yet. Tap ♥ on any dish or restaurant in the Food tab.
                </div>
              ) : (
                <>
                  {wishedDishes.length > 0 && (
                    <div className="wish-subsection">
                      <h3>Favorite Dishes ({wishedDishes.length})</h3>
                      <div className="wish-dish-grid">
                        {wishedDishes.map(({ dish, restaurant }) => (
                          <article className="wish-dish-card" key={dish.id}>
                            <div className="wish-dish-media" onClick={() => onOpenRestaurant(restaurant.id)}>
                              <SmartImage
                                src={getImageSrc(dish) || getImageSrc(restaurant)}
                                alt={dish.name}
                                className="wish-dish-img"
                                fallbackKind="food"
                              />
                              <button
                                type="button"
                                className="fk-wish-btn active"
                                aria-label="Remove dish from wishlist"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavoriteDish(dish.id);
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="wish-dish-body">
                              <div className="sw-dish-badges">
                                <span className={`veg-badge ${dish.is_veg ? 'veg' : 'nonveg'}`}>
                                  <i />
                                </span>
                                {dish.is_bestseller && (
                                  <span className="sw-bestseller-tag"><Flame size={11} /> Bestseller</span>
                                )}
                              </div>
                              <h4 onClick={() => onOpenRestaurant(restaurant.id)}>{dish.name}</h4>
                              <span className="wish-rest-label">{restaurant.name}</span>
                              <div className="fk-rating-row">
                                <span className="rating-pill small">
                                  {Number(dish.rating || 4.4).toFixed(1)} <Star size={10} fill="white" />
                                </span>
                                <strong>{inr(dish.price)}</strong>
                              </div>
                              <div className="wish-dish-actions">
                                <button
                                  type="button"
                                  className="btn sw-btn-primary"
                                  onClick={() => onAddDishToCart({ ...dish, restaurantName: restaurant.name })}
                                >
                                  <ShoppingCart size={14} /> Add to Cart
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  onClick={() => onOpenRestaurant(restaurant.id)}
                                >
                                  Menu <ChevronRight size={14} />
                                </button>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}

                  {wishedRestaurants.length > 0 && (
                    <div className="wish-subsection">
                      <h3>Favorite Restaurants ({wishedRestaurants.length})</h3>
                      <div className="sw-grid">
                        {wishedRestaurants.map((r) => (
                          <article
                            className="sw-rest-card"
                            key={r.id}
                            onClick={() => onOpenRestaurant(r.id)}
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
                                className="sw-fav-btn active"
                                aria-label="Remove restaurant from wishlist"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavoriteRestaurant(r.id);
                                }}
                              >
                                <Trash2 size={15} color="white" />
                              </button>
                              {r.is_pure_veg && (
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
                                <span>{inr(r.cost_for_two)} for two</span>
                              </div>
                              <p className="sw-rest-cuisine">{r.cuisine}</p>
                              <div className="sw-rest-footer">
                                <span className="sw-rest-loc"><MapPin size={12} /> {r.location}</span>
                                <span className="sw-view-menu">View Menu <ChevronRight size={14} /></span>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
