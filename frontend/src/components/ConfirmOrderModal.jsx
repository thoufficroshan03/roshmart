import { useEffect } from 'react';
import { Banknote, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react';
import { inr, calcBill } from '../utils/format';

export default function ConfirmOrderModal({
  open,
  cart,
  address,
  placing,
  onConfirm,
  onCancel,
  t,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !placing) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, placing, onCancel]);

  if (!open) return null;

  const { subtotal, deliveryCharge, gstAmount, total } = calcBill(cart);
  const itemCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="modal-backdrop confirm-backdrop" onClick={() => !placing && onCancel()}>
      <div
        className="confirm-order-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Confirm Your Order"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Close confirmation"
          disabled={placing}
          onClick={onCancel}
        >
          <X size={18} />
        </button>

        <div className="com-icon">
          <CheckCircle2 size={30} />
        </div>
        <h2>Confirm Your Order?</h2>
        <p className="com-sub">
          Please double-check your items, address, and Cash on Delivery total before confirming.
        </p>

        <div className="com-summary">
          <div className="com-addr">
            <MapPin size={15} />
            <span>{address.trim()}</span>
          </div>
          <div className="com-bill-rows">
            <div><span>Items ({itemCount})</span><strong>{inr(subtotal)}</strong></div>
            <div><span>{t.deliveryCharge}</span><strong>{deliveryCharge === 0 ? t.free : inr(deliveryCharge)}</strong></div>
            <div><span>{t.gst}</span><strong>{inr(gstAmount)}</strong></div>
            <div className="com-total"><span>{t.grandTotal}</span><strong>{inr(total)}</strong></div>
          </div>
          <div className="com-pay-note">
            <Banknote size={15} />
            <span><strong>{t.codOnly}</strong> — Online payment unavailable</span>
          </div>
        </div>

        <div className="com-actions">
          <button type="button" className="btn btn-outline" disabled={placing} onClick={onCancel}>
            Go Back
          </button>
          <button type="button" className="btn com-confirm-btn" disabled={placing} onClick={onConfirm}>
            <ShieldCheck size={17} />
            {placing ? 'Confirming…' : `Confirm Order • ${inr(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
