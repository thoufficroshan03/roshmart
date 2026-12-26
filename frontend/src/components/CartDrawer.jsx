import { useEffect, useState } from 'react';
import { X, ShoppingBag, Store, Utensils, ShieldCheck, Banknote, Trash2, MapPin, AlertCircle, Navigation, Loader2 } from 'lucide-react';
import { inr, calcBill, FREE_DELIVERY_THRESHOLD } from '../utils/format';
import { detectCurrentLocation } from '../utils/location';

export default function CartDrawer({
  open,
  onClose,
  cart,
  leaving,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  address,
  onAddressChange,
  onSelectLocation,
  onShowMsg,
  savedAddresses = [],
  onPlaceOrder,
  placing,
  isLoggedIn,
  onGoLogin,
  t,
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [locating, setLocating] = useState(false);

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    try {
      const loc = await detectCurrentLocation();
      onAddressChange(loc.fullAddress || loc.label);
      onSelectLocation?.(loc);
      onShowMsg?.(`Location detected: ${loc.area || loc.label}`);
    } catch (err) {
      onShowMsg?.(err.message || 'Could not detect current location.', true);
    } finally {
      setLocating(false);
    }
  };

  const handleClose = () => {
    setConfirmClear(false);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setConfirmClear(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const productItems = cart.filter((i) => i.type === 'product');
  const foodItems = cart.filter((i) => i.type === 'menu');
  const { subtotal, deliveryCharge, gstAmount, total } = calcBill(cart);
  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const neededForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const renderItem = (item) => {
    const isLeaving = leaving.includes(item.key);
    return (
      <div className={`cd-item ${isLeaving ? 'leaving' : ''}`} key={item.key}>
        <div className="cd-item-info">
          <strong>{item.name}</strong>
          <span>
            {inr(item.price)} × {item.qty} = <em>{inr(item.price * item.qty)}</em>
          </span>
        </div>
        <div className="cd-item-actions">
          <div className="cd-stepper">
            <button type="button" disabled={isLeaving} onClick={() => onUpdateQty(item.key, -1)}>−</button>
            <span>{item.qty}</span>
            <button type="button" disabled={isLeaving} onClick={() => onUpdateQty(item.key, 1)}>+</button>
          </div>
          <button
            type="button"
            className="cd-remove-btn"
            aria-label={`Cancel ${item.name} from cart`}
            title="Remove item from cart"
            disabled={isLeaving}
            onClick={() => onRemoveItem(item.key)}
          >
            <Trash2 size={13} />
            <span>Remove</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="modal-backdrop drawer-mode" onClick={handleClose}>
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()} aria-label="Shopping Cart Drawer">
        <div className="cd-header">
          <div className="cd-title">
            <ShoppingBag size={20} />
            <h2>{t.cart}</h2>
            {totalCount > 0 && <span className="cd-count">{totalCount}</span>}
          </div>
          <div className="cd-header-actions">
            {cart.length > 0 && onClearCart && (
              confirmClear ? (
                <div className="cd-clear-confirm">
                  <span>Clear all?</span>
                  <button
                    type="button"
                    className="cd-clear-yes"
                    onClick={() => {
                      setConfirmClear(false);
                      onClearCart();
                    }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className="cd-clear-no"
                    onClick={() => setConfirmClear(false)}
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="cd-clear-btn"
                  onClick={() => setConfirmClear(true)}
                  aria-label="Clear all items from cart"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
              )
            )}
            <button type="button" className="cd-close" onClick={handleClose} aria-label="Close cart">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="cd-body">
          {cart.length === 0 ? (
            <div className="cd-empty">
              <ShoppingBag size={48} />
              <h3>Your cart is empty</h3>
              <p>Add products or delicious dishes to start your order.</p>
              <button type="button" className="btn" onClick={handleClose}>{t.continueShopping}</button>
            </div>
          ) : (
            <>
              {neededForFree > 0 ? (
                <div className="cd-free-progress">
                  Add <strong>{inr(neededForFree)}</strong> more for <strong>FREE Delivery</strong>!
                </div>
              ) : (
                <div className="cd-free-progress unlocked">
                  🎉 You unlocked <strong>FREE Delivery</strong> on this order!
                </div>
              )}

              {productItems.length > 0 && (
                <div className="cd-group">
                  <div className="cd-group-head">
                    <Store size={15} /> Shopping Products ({productItems.length})
                  </div>
                  {productItems.map(renderItem)}
                </div>
              )}

              {foodItems.length > 0 && (
                <div className="cd-group">
                  <div className="cd-group-head food">
                    <Utensils size={15} /> Food Order ({foodItems.length})
                  </div>
                  {foodItems.map(renderItem)}
                </div>
              )}

              {/* Payment Method Notice: Strictly NO Online Payment */}
              <div className="cod-only-banner compact">
                <Banknote size={18} />
                <div>
                  <strong>{t.codOnly}</strong>
                  <span>{t.noOnlinePaymentNote}</span>
                </div>
              </div>

              <div className="cd-payment-options">
                <div className="cd-pay-row active">
                  <input type="radio" checked readOnly />
                  <span><strong>Cash on Delivery (COD)</strong> — Pay at your door</span>
                </div>
                <div className="cd-pay-row disabled">
                  <AlertCircle size={14} />
                  <span>Online Payment (UPI / Cards / NetBanking) — Unavailable</span>
                </div>
              </div>

              {/* Complete Server-Matched Bill Summary */}
              <div className="cd-bill">
                <h4>{t.billDetails}</h4>
                <div className="cd-bill-row">
                  <span>{t.subtotal}</span>
                  <span>{inr(subtotal)}</span>
                </div>
                <div className="cd-bill-row">
                  <span>{t.deliveryCharge}</span>
                  {deliveryCharge === 0 ? (
                    <span className="cd-free">{t.free}</span>
                  ) : (
                    <span>{inr(deliveryCharge)}</span>
                  )}
                </div>
                <div className="cd-bill-row">
                  <span>{t.gst}</span>
                  <span>{inr(gstAmount)}</span>
                </div>
                <div className="cd-bill-row total">
                  <strong>{t.grandTotal}</strong>
                  <strong>{inr(total)}</strong>
                </div>
                <p className="cd-bill-note">
                  <ShieldCheck size={13} /> Subtotal, delivery fee, GST &amp; final total are verified securely by the server.
                </p>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cd-footer">
            {savedAddresses.length > 0 && (
              <div className="cd-saved-addrs">
                <span><MapPin size={12} /> Quick pick saved address:</span>
                <div className="cd-addr-chips">
                  {savedAddresses.map((a) => {
                    const formatted = `${a.address_line}${a.city ? `, ${a.city}` : ''}${a.pincode ? ` - ${a.pincode}` : ''}`;
                    return (
                      <button
                        type="button"
                        key={a.id}
                        className={address === formatted ? 'active' : ''}
                        onClick={() => onAddressChange(formatted)}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="cd-addr-actions">
              <button
                type="button"
                className="cd-gps-btn"
                disabled={locating}
                onClick={handleUseCurrentLocation}
              >
                {locating ? <Loader2 size={14} className="spin-icon" /> : <Navigation size={14} />}
                <span>{locating ? 'Detecting location…' : 'Use Current Location'}</span>
              </button>
            </div>
            <textarea
              className="input"
              rows="2"
              autoComplete="street-address"
              placeholder="Enter full delivery address..."
              value={address}
              onChange={(e) => onAddressChange(e.target.value)}
            />
            {!isLoggedIn ? (
              <button type="button" className="btn" style={{ width: '100%' }} onClick={() => { handleClose(); onGoLogin(); }}>
                Login to Place Order ({inr(total)})
              </button>
            ) : (
              <button type="button" className="btn cd-checkout-btn" disabled={placing} onClick={onPlaceOrder}>
                <Banknote size={18} />
                {placing ? 'Placing order…' : `${t.placeOrder} • ${inr(total)}`}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
