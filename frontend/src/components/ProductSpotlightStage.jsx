import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, LayoutGrid, Star } from 'lucide-react';
import SmartImage from './SmartImage';
import { inr, getDiscountPercent, getImageSrc } from '../utils/format';

// Per-slide luxury studio color moods (inspired by Maison Petale's tonal palette shifts)
const STUDIO_MOODS = [
  { bg: 'linear-gradient(140deg, #fff6f7 0%, #f4dfe3 55%, #e8cad2 100%)', wm: 'rgba(159, 64, 92, 0.13)', accent: '#9f1239' },
  { bg: 'linear-gradient(140deg, #f3f7ff 0%, #dce7fb 55%, #c4d7f7 100%)', wm: 'rgba(37, 99, 235, 0.12)', accent: '#1d4ed8' },
  { bg: 'linear-gradient(140deg, #fcf8f0 0%, #f3e6cf 55%, #e6d1ae 100%)', wm: 'rgba(146, 98, 36, 0.13)', accent: '#92400e' },
  { bg: 'linear-gradient(140deg, #f2fbf7 0%, #d4efe3 55%, #b8e2ce 100%)', wm: 'rgba(15, 118, 110, 0.13)', accent: '#0f766e' },
  { bg: 'linear-gradient(140deg, #f7f4ff 0%, #e4dcfa 55%, #cfc2f3 100%)', wm: 'rgba(109, 40, 217, 0.12)', accent: '#6d28d9' },
  { bg: 'linear-gradient(140deg, #f6f7f9 0%, #e3e7ee 55%, #cfd6e2 100%)', wm: 'rgba(30, 41, 59, 0.11)', accent: '#0f172a' },
];

export default function ProductSpotlightStage({
  products,
  onSelectProduct,
  onScrollToCatalog,
}) {
  const featured = useMemo(() => {
    const picks = products.filter((p) => p.badge === 'Top Deal' || p.badge === 'Bestseller');
    const source = picks.length >= 6 ? picks : products;
    return source.slice(0, 6);
  }, [products]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [lineupMode, setLineupMode] = useState(false);

  useEffect(() => {
    if (lineupMode || featured.length <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((i) => (i + 1) % featured.length);
    }, 3800);
    return () => clearInterval(id);
  }, [lineupMode, featured.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') setActiveIdx((i) => (i + 1) % featured.length);
      if (e.key === 'ArrowLeft') setActiveIdx((i) => (i - 1 + featured.length) % featured.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [featured.length]);

  if (featured.length === 0) return null;

  const safeIdx = activeIdx % featured.length;
  const active = featured[safeIdx];
  const mood = STUDIO_MOODS[safeIdx % STUDIO_MOODS.length];
  const discount = getDiscountPercent(active.price, active.original_price);
  const watermark = (active.brand || active.category || 'ROSHMART').toUpperCase();

  const getOffset = (idx) => {
    const n = featured.length;
    let diff = idx - safeIdx;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    return diff;
  };

  return (
    <section
      className={`mp2-stage ${lineupMode ? 'lineup' : ''}`}
      style={{ '--mp-bg': mood.bg, '--mp-wm': mood.wm, '--mp-accent': mood.accent }}
      aria-label="Product Luxury Showcase"
    >
      {/* Ambient shifting tonal wash */}
      <div className="mp2-bg-layer" style={{ background: mood.bg }} aria-hidden="true" />
      <div className="mp2-floor-glow" aria-hidden="true" />

      {/* Top Centered Maison-style Header Strip */}
      <div className="mp2-top">
        <span className="mp2-eyebrow">ROSHMART ATELIER</span>
        <div className="mp2-switcher" role="tablist" aria-label="View mode">
          <button
            type="button"
            className={!lineupMode ? 'active' : ''}
            onClick={() => setLineupMode(false)}
          >
            <Sparkles size={13} /> Spotlight
          </button>
          <button
            type="button"
            className={lineupMode ? 'active' : ''}
            onClick={() => setLineupMode(true)}
          >
            <LayoutGrid size={13} /> All 6 Lineup
          </button>
        </div>
        <span className="mp2-counter-top">
          {String(safeIdx + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
        </span>
      </div>

      {/* Edge-to-Edge Giant Watermark Typography */}
      <div className="mp2-watermark" key={`wm-${watermark}`} aria-hidden="true">
        {lineupMode ? 'COLLECTION' : watermark}
      </div>

      {/* Left Vertical Circular Thumbnail Selector Rail */}
      {!lineupMode && (
        <aside className="mp2-thumb-rail" aria-label="Quick product picker">
          {featured.map((p, idx) => (
            <button
              type="button"
              key={p.id}
              className={`mp2-thumb ${idx === safeIdx ? 'active' : ''}`}
              aria-label={p.name}
              onClick={() => setActiveIdx(idx)}
            >
              <SmartImage src={getImageSrc(p)} alt={p.name} className="mp2-thumb-img" fallbackKind="product" />
            </button>
          ))}
        </aside>
      )}

      {/* Main 3D Perspective Arc Carousel OR Seamless 6-Up Standing Lineup */}
      {lineupMode ? (
        <div className="mp2-lineup">
          {featured.map((p, idx) => (
            <button
              type="button"
              key={p.id}
              className={`mp2-lineup-item ${idx === safeIdx ? 'active' : ''}`}
              style={{ animationDelay: `${idx * 55}ms` }}
              onClick={() => {
                setActiveIdx(idx);
                setLineupMode(false);
              }}
            >
              <div className="mp2-lineup-figure">
                <SmartImage src={getImageSrc(p)} alt={p.name} className="mp2-lineup-img" fallbackKind="product" />
              </div>
              <i className="mp2-pedestal-shadow" aria-hidden="true" />
              <span className="mp2-lineup-tag">{p.brand || p.category}</span>
              <strong>{p.name}</strong>
              <em>{inr(p.price)}</em>
            </button>
          ))}
        </div>
      ) : (
        <div className="mp2-arc">
          {featured.map((p, idx) => {
            const offset = getOffset(idx);
            const abs = Math.abs(offset);
            const hidden = abs > 2;
            const tx = offset * 30;
            const ty = abs === 0 ? -4 : abs === 1 ? 14 : 26;
            const rotY = offset * -18;
            const scale = abs === 0 ? 1.04 : abs === 1 ? 0.72 : 0.52;
            const op = abs === 0 ? 1 : abs === 1 ? 0.62 : 0.25;
            const blur = abs === 0 ? 0 : abs === 1 ? 1.4 : 3.2;

            return (
              <button
                type="button"
                key={p.id}
                className={`mp2-slot ${abs === 0 ? 'center' : ''}`}
                style={{
                  transform: `translate(-50%, -50%) translate3d(${tx}vw, ${ty}px, 0) perspective(1100px) rotateY(${rotY}deg) scale(${scale})`,
                  opacity: hidden ? 0 : op,
                  zIndex: 20 - abs * 4,
                  filter: `blur(${blur}px)`,
                  pointerEvents: hidden ? 'none' : 'auto',
                }}
                aria-label={p.name}
                onClick={() => (abs === 0 ? onSelectProduct(p) : setActiveIdx(idx))}
              >
                <div className="mp2-figure">
                  <SmartImage
                    src={getImageSrc(p)}
                    alt={p.name}
                    className="mp2-figure-img"
                    fallbackKind="product"
                    loading="eager"
                  />
                  {abs === 0 && (
                    <div className="mp2-figure-pill">
                      <Star size={12} fill="#fde047" color="#fde047" />
                      <span>{Number(p.rating || 4.5).toFixed(1)}</span>
                      {discount > 0 && <b>{discount}% OFF</b>}
                    </div>
                  )}
                </div>
                <i className="mp2-pedestal-shadow big" aria-hidden="true" />
              </button>
            );
          })}

          <button
            type="button"
            className="mp2-arrow left"
            aria-label="Previous featured product"
            onClick={() => setActiveIdx((i) => (i - 1 + featured.length) % featured.length)}
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="mp2-arrow right"
            aria-label="Next featured product"
            onClick={() => setActiveIdx((i) => (i + 1) % featured.length)}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}

      {/* Bottom Corner Editorial Metadata */}
      <div className="mp2-bottom">
        <button type="button" className="mp2-shop-link" onClick={onScrollToCatalog}>
          <span>SHOP ALL {products.length} ITEMS</span>
          <i><ArrowRight size={15} /></i>
        </button>

        {!lineupMode && (
          <div className="mp2-center-meta" key={`cm-${active.id}`}>
            <span>{active.category}</span> • <span>{active.delivery_text || 'Free Delivery ₹499+'}</span>
          </div>
        )}

        <div className="mp2-hero-caption" key={`hc-${active.id}`} onClick={() => onSelectProduct(active)}>
          <div className="mp2-hc-num">
            {String(safeIdx + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
          </div>
          <h2>{active.brand || active.category}</h2>
          <p>{active.name} — <strong>{inr(active.price)}</strong></p>
          <span className="mp2-hc-cta">OPEN PRODUCT PAGE →</span>
        </div>
      </div>
    </section>
  );
}
