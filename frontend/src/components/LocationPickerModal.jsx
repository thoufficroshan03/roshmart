import { useEffect, useState } from 'react';
import { X, MapPin, Navigation, Search, CheckCircle2, Loader2, Home } from 'lucide-react';
import { POPULAR_LOCATIONS, detectCurrentLocation } from '../utils/location';

export default function LocationPickerModal({
  open,
  onClose,
  selectedLocation,
  onSelectLocation,
  savedAddresses = [],
}) {
  const [manualText, setManualText] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleUseCurrent = async () => {
    setError('');
    setDetecting(true);
    try {
      const loc = await detectCurrentLocation();
      onSelectLocation(loc);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not access your current location.');
    } finally {
      setDetecting(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const cleaned = manualText.trim();
    if (!cleaned) return;
    const parts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
    const area = parts[0] || cleaned;
    const city = parts[1] || '';
    const pincodeMatch = cleaned.match(/\b\d{6}\b/);
    onSelectLocation({
      label: cleaned,
      area,
      city,
      pincode: pincodeMatch ? pincodeMatch[0] : '',
      fullAddress: cleaned,
      isCurrent: false,
    });
    setManualText('');
    setError('');
    onClose();
  };

  const filteredPresets = manualText.trim()
    ? POPULAR_LOCATIONS.filter((p) =>
      p.label.toLowerCase().includes(manualText.trim().toLowerCase()) ||
      p.pincode.includes(manualText.trim())
    )
    : POPULAR_LOCATIONS;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="location-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Choose delivery location"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="loc-modal-head">
          <div>
            <h2>Choose your delivery location</h2>
            <p>See nearby shops, restaurants &amp; faster delivery options.</p>
          </div>
          <button type="button" className="cd-close" onClick={onClose} aria-label="Close location picker">
            <X size={19} />
          </button>
        </div>

        <button
          type="button"
          className="loc-gps-btn"
          disabled={detecting}
          onClick={handleUseCurrent}
        >
          {detecting ? <Loader2 size={18} className="spin-icon" /> : <Navigation size={18} />}
          <div>
            <strong>{detecting ? 'Detecting current location…' : 'Use Current Location'}</strong>
            <span>Using GPS • auto-fills your area &amp; address</span>
          </div>
        </button>

        {error && <p className="loc-error">{error}</p>}

        <form className="loc-search-form" onSubmit={handleManualSubmit}>
          <div className="loc-search-input">
            <Search size={16} />
            <input
              type="text"
              placeholder="Enter area, street, city or pincode..."
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
            />
          </div>
          <button type="submit" className="btn" disabled={!manualText.trim()}>
            Apply
          </button>
        </form>

        {savedAddresses.length > 0 && (
          <div className="loc-section">
            <h4><Home size={14} /> Saved Addresses</h4>
            <div className="loc-saved-list">
              {savedAddresses.map((a) => {
                const label = a.city ? `${a.label} — ${a.city}` : a.label;
                const fullAddress = `${a.address_line}${a.city ? `, ${a.city}` : ''}${a.pincode ? ` - ${a.pincode}` : ''}`;
                const active = selectedLocation?.fullAddress === fullAddress;
                return (
                  <button
                    type="button"
                    key={a.id}
                    className={`loc-saved-row ${active ? 'active' : ''}`}
                    onClick={() => {
                      onSelectLocation({
                        label: a.city || a.label,
                        area: a.address_line.split(',')[0].trim() || a.label,
                        city: a.city || '',
                        pincode: a.pincode || '',
                        fullAddress,
                        isCurrent: false,
                      });
                      onClose();
                    }}
                  >
                    <MapPin size={15} />
                    <div>
                      <strong>{label}</strong>
                      <span>{fullAddress}</span>
                    </div>
                    {active && <CheckCircle2 size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="loc-section">
          <h4><MapPin size={14} /> Popular Locations</h4>
          <div className="loc-chips">
            {filteredPresets.map((p) => {
              const active = selectedLocation?.label === p.label;
              return (
                <button
                  type="button"
                  key={p.label}
                  className={active ? 'active' : ''}
                  onClick={() => {
                    onSelectLocation({ ...p, fullAddress: `${p.label} - ${p.pincode}`, isCurrent: false });
                    onClose();
                  }}
                >
                  {p.label}
                </button>
              );
            })}
            {filteredPresets.length === 0 && (
              <p className="muted-text" style={{ fontSize: '0.82rem' }}>
                No preset match — press Apply to use “{manualText.trim()}”.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
