import { useState, useEffect } from 'react';
import { Star, Package, ArrowRight, ShoppingBag } from 'lucide-react';
import { inr } from '../utils/format';

const PARTICLES = [
  { x: '-160px', y: '-125px', c: '#fde047', d: '260ms' },
  { x: '150px', y: '-135px', c: '#ffffff', d: '300ms' },
  { x: '-200px', y: '18px', c: '#86efac', d: '340ms' },
  { x: '205px', y: '12px', c: '#fde047', d: '310ms' },
  { x: '-120px', y: '130px', c: '#ffffff', d: '360ms' },
  { x: '125px', y: '120px', c: '#bbf7d0', d: '320ms' },
  { x: '0px', y: '-185px', c: '#fef08a', d: '280ms' },
  { x: '-65px', y: '-160px', c: '#86efac', d: '330ms' },
  { x: '75px', y: '-155px', c: '#ffffff', d: '350ms' },
  { x: '-170px', y: '-50px', c: '#fef08a', d: '370ms' },
  { x: '175px', y: '-55px', c: '#86efac', d: '290ms' },
  { x: '0px', y: '155px', c: '#fde047', d: '380ms' },
];

function ThankYouInner({ order, onSubmitFeedback, onViewOrders, onContinue, t }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await onSubmitFeedback(order.id, rating, comment);
    if (ok) setSubmitted(true);
    setSubmitting(false);
  };

  return (
    <div
      className={`thankyou-fullscreen ${entered ? 'entered' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Order Placed Successfully"
    >
      <div className="ty-particles" aria-hidden="true">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="ty-dot"
            style={{ '--tx': p.x, '--ty': p.y, '--dc': p.c, animationDelay: p.d }}
          />
        ))}
      </div>

      <div className="ty-content">
        <div className="ty-check-circle">
          <svg viewBox="0 0 64 64" width="64" height="64">
            <circle className="ty-ring" cx="32" cy="32" r="28" fill="none" stroke="white" strokeWidth="4" />
            <path className="ty-tick" d="M20 33 L29 42 L45 24" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h1>{t.thankYou}</h1>
        <p className="ty-sub">
          Order <strong>#{order.id}</strong> confirmed • Payment: <strong>Cash on Delivery Only</strong>
        </p>

        <div className="ty-bill-card">
          <div><span>Subtotal</span><strong>{inr(order.subtotal)}</strong></div>
          <div><span>Delivery</span><strong>{Number(order.delivery_charge) === 0 ? t.free : inr(order.delivery_charge)}</strong></div>
          <div><span>GST (5%)</span><strong>{inr(order.gst_amount)}</strong></div>
          <div className="ty-bill-total"><span>Total (COD)</span><strong>{inr(order.total_price)}</strong></div>
        </div>

        <div className="ty-feedback-card">
          {submitted ? (
            <div className="ty-fb-done">
              <Star size={24} fill="#fde047" color="#fde047" />
              <strong>Thanks for rating us {rating}/5 stars!</strong>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h3>How was your ordering experience?</h3>
              <div className="ty-stars">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    aria-label={`${s} star`}
                    onClick={() => setRating(s)}
                  >
                    <Star
                      size={30}
                      fill={s <= rating ? '#fde047' : 'none'}
                      color={s <= rating ? '#fde047' : 'rgba(255,255,255,0.65)'}
                    />
                  </button>
                ))}
              </div>
              <textarea
                className="ty-textarea"
                rows="2"
                placeholder="Share quick feedback (optional)..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button type="submit" className="ty-fb-btn" disabled={submitting}>
                {submitting ? 'Saving…' : t.submitFeedback}
              </button>
            </form>
          )}
        </div>

        <div className="ty-actions">
          <button type="button" className="ty-btn-white" onClick={onViewOrders}>
            <Package size={18} /> {t.viewOrders}
          </button>
          <button type="button" className="ty-btn-ghost" onClick={onContinue}>
            <ShoppingBag size={18} /> {t.continueShopping} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ThankYouOverlay({ order, ...props }) {
  if (!order) return null;
  return <ThankYouInner key={order.id} order={order} {...props} />;
}
