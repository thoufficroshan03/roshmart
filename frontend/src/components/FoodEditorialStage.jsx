import { useState, useEffect } from 'react';
import { ArrowRight, Search, MapPin, Flame, Clock, Star } from 'lucide-react';
import SmartImage from './SmartImage';
import { getImageSrc } from '../utils/format';

const SCENES = [
  { id: 'toss', num: '01', label: 'THE TOSS' },
  { id: 'ballet', num: '02', label: 'INGREDIENT BALLET' },
  { id: 'masterpiece', num: '03', label: 'THE MASTERPIECE' },
];

const LEFT_NOTES = [
  { name: 'Seeraga Samba', sub: 'Fragrant short grain', cls: 'n1' },
  { name: 'Hand-Ground Masala', sub: '21 roasted spices', cls: 'n2' },
  { name: 'Fresh Curry Leaves', sub: 'Aromatic tempering', cls: 'n3' },
];

const RIGHT_NOTES = [
  { name: 'Pure Cow Ghee', sub: 'Rich golden finish', cls: 'n1' },
  { name: 'Crispy Shallots', sub: 'Slow caramelised', cls: 'n2' },
  { name: 'Mint Onion Raita', sub: 'Chilled balance', cls: 'n3' },
];

export default function FoodEditorialStage({
  restaurants,
  foodQuery,
  onFoodQueryChange,
  onExploreMenu,
  totalDishCount,
  fastestMins,
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);

  const findHeroDish = () => {
    for (const r of restaurants) {
      const bs = (r.menu_items || []).find((m) => m.is_bestseller && (m.image || m.image_url));
      if (bs) return { dish: bs, restaurant: r };
    }
    if (restaurants[0]) return { dish: restaurants[0].menu_items?.[0] || restaurants[0], restaurant: restaurants[0] };
    return null;
  };
  const heroDish = findHeroDish();

  // Pull 3 secondary dish thumbnails to float as orbital satellites in Scene 02!
  const satellites = (() => {
    const out = [];
    for (const r of restaurants) {
      for (const m of r.menu_items || []) {
        const src = getImageSrc(m);
        if (src && m.id !== heroDish?.dish?.id && !out.includes(src)) {
          out.push(src);
        }
        if (out.length === 4) return out;
      }
    }
    return out;
  })();

  useEffect(() => {
    if (searchFocused) return;
    const id = setInterval(() => {
      setSceneIdx((i) => (i + 1) % SCENES.length);
    }, 4600);
    return () => clearInterval(id);
  }, [searchFocused]);

  const scene = SCENES[sceneIdx];
  const heroImg = heroDish ? getImageSrc(heroDish.dish) || getImageSrc(heroDish.restaurant) : null;

  return (
    <section
      className={`bn2-stage is-${scene.id}`}
      aria-label="Food Editorial Experience"
    >
      {/* Animated Curtain Background Wipe between Terracotta & Cream */}
      <div className={`bn2-wipe-bg is-${scene.id}`} aria-hidden="true" />

      {/* Vertical left chapter ruler */}
      <div className="bn2-ruler" aria-hidden="true">
        <span>{scene.num}</span>
        <i />
        <span>{scene.label}</span>
      </div>

      {/* Vertical right dots */}
      <div className="bn2-dots" role="tablist" aria-label="Food chapters">
        {SCENES.map((s, i) => (
          <button
            type="button"
            key={s.id}
            className={i === sceneIdx ? 'active' : ''}
            aria-label={s.label}
            onClick={() => setSceneIdx(i)}
          />
        ))}
      </div>

      {/* SCENE 01: THE TOSS — Bold Terracotta Drama */}
      {scene.id === 'toss' && (
        <div className="bn2-scene bn2-toss" key="toss">
          <div className="bn2-copy">
            <div className="bn2-loc">
              <MapPin size={13} /> Delivering hot to <strong>Chennai • T. Nagar</strong>
            </div>
            <span className="bn2-kicker light">01 • THE TOSS</span>
            <h1>
              <span>LOVE AT</span>
              <span>FIRST</span>
              <span>BITE.</span>
            </h1>
            <p>
              Fired in a hot wok. Sealed in brass handis.{' '}
              <strong>{restaurants.length}</strong> kitchens,{' '}
              <strong>{totalDishCount}</strong> dishes
              {fastestMins !== null ? ` • from ${fastestMins} mins` : ''}.
            </p>
            <button type="button" className="bn2-cta-pill cream" onClick={onExploreMenu}>
              EXPLORE THE MENU <ArrowRight size={16} />
            </button>
          </div>

          <div className="bn2-toss-art">
            {/* Rising steam & floating spice sparks */}
            <div className="bn2-steam" aria-hidden="true">
              <i /><i /><i />
            </div>
            <div className="bn2-spice-dots" aria-hidden="true">
              <b className="s1" /><b className="s2" /><b className="s3" /><b className="s4" /><b className="s5" />
            </div>
            <div className="bn2-hero-platter">
              <SmartImage
                src={heroImg}
                alt={heroDish?.dish?.name || 'Featured Dish'}
                className="bn2-hero-img"
                fallbackKind="food"
                loading="eager"
              />
            </div>
            {heroDish && (
              <div className="bn2-floating-card">
                <Flame size={15} />
                <div>
                  <span>{heroDish.restaurant.name}</span>
                  <strong>{heroDish.dish.name}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SCENE 02: THE INGREDIENT BALLET — Warm Cream Exploded Orbit */}
      {scene.id === 'ballet' && (
        <div className="bn2-scene bn2-ballet" key="ballet">
          <div className="bn2-ballet-title">
            <span className="bn2-kicker dark">02 • THE INGREDIENT BALLET</span>
            <h2>A LITTLE BIT OF EVERYTHING.</h2>
          </div>

          <div className="bn2-ballet-stage">
            <div className="bn2-notes left">
              {LEFT_NOTES.map((n, i) => (
                <div className={`bn2-note left ${n.cls}`} style={{ animationDelay: `${120 + i * 95}ms` }} key={n.name}>
                  <div>
                    <strong>{n.name}</strong>
                    <span>{n.sub}</span>
                  </div>
                  <svg viewBox="0 0 60 16" className="bn2-leader" aria-hidden="true">
                    <path d="M2 8 Q 30 2, 58 8" fill="none" stroke="#b45309" strokeWidth="1.6" />
                    <circle cx="57" cy="8" r="2.5" fill="#b45309" />
                  </svg>
                </div>
              ))}
            </div>

            <div className="bn2-orbit-hub">
              <div className="bn2-orbit-ring" aria-hidden="true" />
              <div className="bn2-ballet-dish">
                <SmartImage
                  src={heroImg}
                  alt="Signature dish exploded view"
                  className="bn2-ballet-img"
                  fallbackKind="food"
                  loading="eager"
                />
              </div>
              {satellites.map((src, idx) => (
                <div className={`bn2-sat sat-${idx + 1}`} key={src}>
                  <img src={src} alt="" loading="eager" />
                </div>
              ))}
            </div>

            <div className="bn2-notes right">
              {RIGHT_NOTES.map((n, i) => (
                <div className={`bn2-note right ${n.cls}`} style={{ animationDelay: `${160 + i * 95}ms` }} key={n.name}>
                  <svg viewBox="0 0 60 16" className="bn2-leader" aria-hidden="true">
                    <circle cx="3" cy="8" r="2.5" fill="#b45309" />
                    <path d="M4 8 Q 30 14, 58 8" fill="none" stroke="#b45309" strokeWidth="1.6" />
                  </svg>
                  <div>
                    <strong>{n.name}</strong>
                    <span>{n.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SCENE 03: THE MASTERPIECE — Plated Finale */}
      {scene.id === 'masterpiece' && (
        <div className="bn2-scene bn2-master" key="masterpiece">
          <span className="bn2-kicker dark">03 • THE MASTERPIECE</span>
          <h2>YOUR TABLE IS WAITING.</h2>

          <div className="bn2-porcelain">
            <div className="bn2-plate-sheen" aria-hidden="true" />
            <SmartImage
              src={heroImg}
              alt={heroDish?.dish?.name || 'Masterpiece dish'}
              className="bn2-plate-photo"
              fallbackKind="food"
              loading="eager"
            />
          </div>

          <div className="bn2-master-meta">
            <span><Star size={14} fill="#15803d" color="#15803d" /> Top-Rated Chennai Kitchens</span>
            <span><Clock size={14} /> Hot Delivery in {fastestMins || 20} mins</span>
          </div>

          <button type="button" className="bn2-cta-pill ink" onClick={onExploreMenu}>
            BROWSE ALL {restaurants.length} RESTAURANTS <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* Integrated Bottom Search + Animated Chapter Progress Strip */}
      <div className="bn2-bottom-bar">
        <div className="bn2-search">
          <Search size={17} />
          <input
            type="search"
            enterKeyHint="search"
            aria-label="Search restaurants or dishes"
            placeholder="Search biryani, dosa, pizza, or kitchen..."
            value={foodQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onChange={(e) => {
              onFoodQueryChange(e.target.value);
              if (e.target.value.trim()) onExploreMenu();
            }}
          />
        </div>

        <div className="bn2-chapters" role="tablist" aria-label="Jump to food story chapter">
          {SCENES.map((s, idx) => (
            <button
              type="button"
              key={s.id}
              className={idx === sceneIdx ? 'active' : ''}
              onClick={() => setSceneIdx(idx)}
            >
              <small>{s.num}</small>
              <strong>{s.label}</strong>
              <i><b key={`${s.id}-${idx === sceneIdx}`} /></i>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
