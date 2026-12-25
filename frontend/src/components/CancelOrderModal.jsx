import { useState, useEffect } from 'react';
import { AlertTriangle, RotateCcw, X, XCircle } from 'lucide-react';
import { inr } from '../utils/format';

const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered by mistake',
  'Delivery taking too long',
  'Found a better price',
  'Want to change address / items',
];

export default function CancelOrderModal({ order, cancelling, onConfirm, onClose }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]);

  useEffect(() => {
    if (!order) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !cancelling) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, cancelling, onClose]);

  if (!order) return null;

  const hasProducts = (order.items || []).some((i) => i.item_type === 'product');

  return (
    <div className="modal-backdrop confirm-backdrop" onClick={() => !cancelling && onClose()}>
      <div
        className="confirm-order-modal cancel-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Cancel Order Confirmation"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Close cancel confirmation"
          disabled={cancelling}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="com-icon danger">
          <AlertTriangle size={28} />
        </div>

        <h2>Cancel Order #{order.id}?</h2>
        <p className="com-sub">
          Are you sure you want to cancel this order? Its details will remain visible in Cancelled orders.
        </p>

        <div className="com-summary">
          <div className="com-bill-rows">
            {(order.items || []).map((i, idx) => (
              <div key={`${order.id}-${idx}`}>
                <span>{i.qty} × {i.name}</span>
                <strong>{inr(Number(i.price) * i.qty)}</strong>
              </div>
            ))}
            <div className="com-total danger-total">
              <span>Order Total (COD)</span>
              <strong>{inr(order.total_price)}</strong>
            </div>
          </div>

          {hasProducts && (
            <div className="cancel-stock-note">
              <RotateCcw size={14} />
              <span>Product stock quantity will be restored automatically.</span>
            </div>
          )}

          <label className="cancel-reason-label">
            <span>Reason for cancellation</span>
            <select
              className="input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {CANCEL_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="com-actions">
          <button type="button" className="btn btn-outline" disabled={cancelling} onClick={onClose}>
            Keep Order
          </button>
          <button
            type="button"
            className="btn btn-danger-solid com-cancel-btn"
            disabled={cancelling}
            onClick={() => onConfirm(order.id)}
          >
            <XCircle size={17} />
            {cancelling ? 'Cancelling…' : 'Yes, Cancel Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
