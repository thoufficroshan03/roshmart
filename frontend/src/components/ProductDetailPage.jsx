import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  ArrowLeft, Star, Heart, ShieldCheck, Truck, RotateCcw, Banknote,
  CheckCircle2, ShoppingCart, Zap, MapPin, Package, Info, MessageSquarePlus,
  AlertCircle,
} from 'lucide-react';
import SmartImage from './SmartImage';
import { API_URL, inr, getDiscountPercent, formatReviews, getImageSrc, extractErrorMessage } from '../utils/format';

export default function ProductDetailPage({
  product,
  onBack,
  cart,
  onAddToCart,
  onUpdateQty,
  wishlist,
  onToggleWishlist,
  onOpenCart,
  token,
  onGoLogin,
  onShowMsg,
  onReviewAdded,
  t,
}) {
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pinStatus, setPinStatus] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/products/${product.id}/reviews/`);
      setReviews(res.data);
    } catch {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [product.id]);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/products/${product.id}/reviews/`)
      .then((res) => {
        if (!cancelled) setReviews(res.data);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const discount = getDiscountPercent(product.price, product.original_price);
  const qty = cart.find((i) => i.key === `product-${product.id}`)?.qty || 0;
  const wished = wishlist.includes(product.id);
  const highlights = (product.highlights || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const specRows = (product.specifications || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(':');
      if (idx === -1) return { key: 'Detail', val: line };
      return { key: line.slice(0, idx).trim(), val: line.slice(idx + 1).trim() };
    });

  const checkPincode = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPinStatus('Enter a valid 6-digit Indian pincode.');
      return;
    }
    setPinStatus(`Delivery available to ${pincode.trim()} • Expected in 1–2 days (COD Only)`);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!token) {
      onShowMsg('Please login to post a product review.', true);
      onGoLogin();
      return;
    }
    if (!reviewComment.trim()) {
      onShowMsg('Please write your review comment.', true);
      return;
    }
    setSubmittingReview(true);
    try {
      await axios.post(
        `${API_URL}/products/${product.id}/reviews/`,
        {
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      onShowMsg('Thank you! Your review has been posted.');
      await loadReviews();
      onReviewAdded?.();
    } catch (err) {
      onShowMsg(extractErrorMessage(err.response?.data, 'Could not submit review.'), true);
    } finally {
      setSubmittingReview(false);
    }
  };

  const ratingBars = [
    { star: 5, pct: 68 },
    { star: 4, pct: 19 },
    { star: 3, pct: 7 },
    { star: 2, pct: 3 },
    { star: 1, pct: 3 },
  ];

  return (
    <div className="pdp-page">
      <div className="pdp-breadcrumb">
        <button type="button" className="sw-back-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Back to {product.category || 'Products'}
        </button>
        <span className="pdp-crumb-path">
          Home / {product.category} / {product.brand} / <strong>{product.name}</strong>
        </span>
      </div>

      {/* Main Two-Column Product Showcase */}
      <div className="pdp-hero-grid">
        <div className="pdp-media-col">
          <div className="pdp-img-frame">
            {product.badge && <span className="fk-badge">{product.badge}</span>}
            <button
              type="button"
              className={`fk-wish-btn large ${wished ? 'active' : ''}`}
              aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
              onClick={() => onToggleWishlist(product.id)}
            >
              <Heart size={20} fill={wished ? '#ef4444' : 'none'} />
            </button>
            <SmartImage
              src={getImageSrc(product)}
              alt={product.name}
              className="pdp-main-img"
              fallbackKind="product"
              loading="eager"
            />
          </div>

          <div className="pdp-cta-row">
            {product.stock === 0 ? (
              <button type="button" className="btn pdp-btn-lg" disabled>{t.outOfStock}</button>
            ) : qty > 0 ? (
              <div className="fk-stepper large">
                <button type="button" onClick={() => onUpdateQty(`product-${product.id}`, -1)}>−</button>
                <span>{qty} in Cart</span>
                <button type="button" onClick={() => onUpdateQty(`product-${product.id}`, 1)}>+</button>
              </div>
            ) : (
              <button
                type="button"
                className="btn pdp-btn-lg"
                onClick={() => onAddToCart(product, 'product')}
              >
                <ShoppingCart size={18} /> {t.addToCart}
              </button>
            )}
            <button
              type="button"
              className="btn btn-buy-now pdp-btn-lg"
              disabled={product.stock === 0}
              onClick={() => {
                if (qty === 0) onAddToCart(product, 'product');
                onOpenCart();
              }}
            >
              <Zap size={18} /> {t.buyNow}
            </button>
          </div>
        </div>

        <div className="pdp-info-col">
          <div className="pdp-top-meta">
            <span className="fk-brand-tag">{product.brand || product.category}</span>
            {product.is_assured && (
              <span className="fk-assured-pill">
                <ShieldCheck size={13} /> RoshMart Assured
              </span>
            )}
          </div>

          <h1 className="pdp-title">{product.name}</h1>

          <div className="fk-rating-row">
            <span className="rating-pill">
              {Number(product.rating || 4.3).toFixed(1)} <Star size={12} fill="white" />
            </span>
            <span className="fk-reviews">
              {formatReviews(product.reviews_count)} Ratings &amp; {reviews.length} Written Reviews
            </span>
          </div>

          <div className="pdp-price-card">
            <div className="pdp-price-line">
              <span className="pdp-price">{inr(product.price)}</span>
              {discount > 0 && (
                <>
                  <span className="fk-mrp pdp-mrp">{inr(product.original_price)}</span>
                  <span className="pdp-off">{discount}% off</span>
                </>
              )}
            </div>
            <div className="pdp-tax-note">+ 5% GST • Delivery ₹40 (FREE on orders ₹499+)</div>
          </div>

          {/* Live Stock Status Banner */}
          <div className={`pdp-stock-pill ${product.stock === 0 ? 'out' : product.stock <= 5 ? 'low' : 'in'}`}>
            <Package size={16} />
            {product.stock === 0 ? (
              <strong>Out of Stock</strong>
            ) : product.stock <= 5 ? (
              <strong>Hurry! Only {product.stock} {t.onlyLeft} in stock</strong>
            ) : (
              <strong>{t.inStock} — {product.stock} units available</strong>
            )}
          </div>

          {/* Explicit No Online Payment Notice */}
          <div className="cod-only-banner">
            <Banknote size={18} />
            <div>
              <strong>{t.codOnly}</strong>
              <span>{t.noOnlinePaymentNote}</span>
            </div>
          </div>

          <p className="pdp-description">{product.description}</p>

          {/* Delivery Pincode Checker */}
          <div className="pdp-section-box">
            <h3><MapPin size={16} /> Check Delivery &amp; ETA</h3>
            <form className="pm-pincode" onSubmit={checkPincode}>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="Enter 6-digit Pincode"
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, ''));
                  setPinStatus('');
                }}
              />
              <button type="submit">Check</button>
            </form>
            <div className="pdp-delivery-sub">
              <Truck size={15} /> {product.delivery_text || 'Free delivery by Tomorrow'}
            </div>
            {pinStatus && <div className="pm-pin-status">{pinStatus}</div>}
          </div>

          {/* Highlights */}
          {highlights.length > 0 && (
            <div className="pdp-section-box">
              <h3>Highlights</h3>
              <ul className="pdp-highlights">
                {highlights.map((h) => (
                  <li key={h}><CheckCircle2 size={15} /> <span>{h}</span></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Specifications & Order / Return Details Grid */}
      <div className="pdp-details-grid">
        <div className="pdp-panel">
          <h2><Info size={18} /> Product Specifications</h2>
          <table className="pdp-spec-table">
            <tbody>
              <tr><th>Brand</th><td>{product.brand || 'RoshMart'}</td></tr>
              <tr><th>Category</th><td>{product.category}</td></tr>
              <tr><th>Available Stock</th><td>{product.stock} units</td></tr>
              {specRows.map((row) => (
                <tr key={`${row.key}-${row.val}`}>
                  <th>{row.key}</th>
                  <td>{row.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pdp-panel">
          <h2><RotateCcw size={18} /> Order, Warranty &amp; Return Details</h2>
          <div className="pdp-policy-list">
            <div className="pdp-policy-item">
              <RotateCcw size={18} />
              <div>
                <strong>Return Policy</strong>
                <span>{product.return_policy || '7 Days Easy Replacement'} — return/replace seamlessly from My Orders.</span>
              </div>
            </div>
            <div className="pdp-policy-item">
              <ShieldCheck size={18} />
              <div>
                <strong>Warranty</strong>
                <span>{product.warranty || '1 Year Manufacturer Warranty'}</span>
              </div>
            </div>
            <div className="pdp-policy-item">
              <Banknote size={18} />
              <div>
                <strong>Payment Policy (No Online Payment)</strong>
                <span>Strictly Cash on Delivery. Pay only after receiving your package.</span>
              </div>
            </div>
            <div className="pdp-policy-item">
              <AlertCircle size={18} />
              <div>
                <strong>Order Cancellation</strong>
                <span>Cancel anytime before delivery from My Orders. Stock is restored automatically.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ratings, Reviews & Feedback Section */}
      <div className="pdp-panel pdp-reviews-panel">
        <h2><Star size={18} fill="#16803c" color="#16803c" /> Ratings &amp; Customer Feedback</h2>

        <div className="pdp-reviews-layout">
          <div className="pdp-rating-summary">
            <div className="pdp-big-score">
              <strong>{Number(product.rating || 4.3).toFixed(1)}</strong>
              <Star size={24} fill="#16803c" color="#16803c" />
            </div>
            <span className="fk-reviews">{formatReviews(product.reviews_count)} Ratings</span>
            <div className="pdp-bars">
              {ratingBars.map((b) => (
                <div className="pdp-bar-row" key={b.star}>
                  <span>{b.star}★</span>
                  <div className="pdp-bar-track">
                    <div className="pdp-bar-fill" style={{ width: `${b.pct}%` }} />
                  </div>
                  <span>{b.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pdp-review-form-box">
            <h3><MessageSquarePlus size={16} /> Write a Review</h3>
            <form onSubmit={submitReview}>
              <div className="star-picker" role="group" aria-label="Select rating">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={s <= reviewRating ? 'active' : ''}
                    onClick={() => setReviewRating(s)}
                    aria-label={`${s} star`}
                  >
                    <Star size={22} fill={s <= reviewRating ? '#f59e0b' : 'none'} />
                  </button>
                ))}
                <span>{reviewRating} / 5</span>
              </div>
              <input
                className="input"
                type="text"
                placeholder="Review headline (e.g. Worth every rupee!)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
              />
              <textarea
                className="input"
                rows="3"
                placeholder="Share your experience with quality, delivery, and packaging..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
              <button type="submit" className="btn" disabled={submittingReview}>
                {submittingReview ? 'Posting…' : token ? 'Post Review' : 'Login to Review'}
              </button>
            </form>
          </div>
        </div>

        <div className="pdp-review-list">
          {reviewsLoading ? (
            <p className="muted-text">Loading customer reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="muted-text">No written reviews yet. Be the first to review this product!</p>
          ) : (
            reviews.map((rv) => (
              <article className="pdp-review-card" key={rv.id}>
                <div className="pdp-rv-head">
                  <span className="rating-pill small">
                    {rv.rating} <Star size={10} fill="white" />
                  </span>
                  <strong>{rv.title || 'Verified Customer Review'}</strong>
                </div>
                <p>{rv.comment}</p>
                <div className="pdp-rv-meta">
                  <span>{rv.username}</span> •{' '}
                  <span>{new Date(rv.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
