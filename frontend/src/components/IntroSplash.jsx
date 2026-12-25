import { useState, useEffect } from 'react';
import { ShoppingBag, Utensils, Zap, Heart } from 'lucide-react';
import RoshMartLogo from './RoshMartLogo';

const BRAND_LETTERS = [
  { ch: 'R', cls: 'c1', d: '60ms' },
  { ch: 'o', cls: 'c2', d: '95ms' },
  { ch: 's', cls: 'c3', d: '130ms' },
  { ch: 'h', cls: 'c4', d: '165ms' },
  { ch: 'M', cls: 'g1', d: '215ms' },
  { ch: 'a', cls: 'g2', d: '250ms' },
  { ch: 'r', cls: 'g3', d: '285ms' },
  { ch: 't', cls: 'g4', d: '320ms' },
];

const SPARK_BURST = [
  { a: '0deg', r: '185px', c: '#fde047' },
  { a: '36deg', r: '210px', c: '#ff4d94' },
  { a: '72deg', r: '175px', c: '#38bdf8' },
  { a: '108deg', r: '215px', c: '#4ade80' },
  { a: '144deg', r: '190px', c: '#fb923c' },
  { a: '180deg', r: '205px', c: '#e879f9' },
  { a: '216deg', r: '180px', c: '#fde047' },
  { a: '252deg', r: '215px', c: '#22d3ee' },
  { a: '288deg', r: '185px', c: '#fb7185' },
  { a: '324deg', r: '200px', c: '#a3e635' },
];

export default function IntroSplash({ onDone, autoExit = true }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!autoExit) return;
    // Fast, punchy, high-energy intro (~1.9s total)
    const startExit = setTimeout(() => setExiting(true), 1350);
    const finish = setTimeout(() => onDone(), 1920);
    return () => {
      clearTimeout(startExit);
      clearTimeout(finish);
    };
  }, [onDone, autoExit]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onDone(), 520);
  };

  return (
    <div
      className={`intro-v2 ${exiting ? 'exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to RoshMart"
      onClick={handleSkip}
    >
      {/* Colorful animated prism mesh blobs */}
      <div className="iv2-blob b1" aria-hidden="true" />
      <div className="iv2-blob b2" aria-hidden="true" />
      <div className="iv2-blob b3" aria-hidden="true" />
      <div className="iv2-blob b4" aria-hidden="true" />

      {/* Spinning prismatic orbital rings */}
      <div className="iv2-orbit r1" aria-hidden="true" />
      <div className="iv2-orbit r2" aria-hidden="true" />

      {/* Floating category icons converging */}
      <div className="iv2-float-icons" aria-hidden="true">
        <span className="iv2-fi i1"><ShoppingBag size={22} /></span>
        <span className="iv2-fi i2"><Utensils size={22} /></span>
        <span className="iv2-fi i3"><Zap size={20} /></span>
        <span className="iv2-fi i4"><Heart size={20} /></span>
      </div>

      {/* Radial colorful confetti sparks */}
      <div className="iv2-sparks" aria-hidden="true">
        {SPARK_BURST.map((s, idx) => (
          <i
            key={idx}
            style={{ '--ang': s.a, '--rad': s.r, '--col': s.c, animationDelay: `${180 + idx * 24}ms` }}
          />
        ))}
      </div>

      {/* Center Kinetic Logo */}
      <div className="iv2-core">
        <div className="iv2-logo-badge">
          <RoshMartLogo size={88} className="iv2-logo-svg" />
        </div>

        <h1 className="iv2-wordmark" aria-label="RoshMart">
          {BRAND_LETTERS.map((l, i) => (
            <span
              key={i}
              className={`iv2-ch ${l.cls}`}
              style={{ animationDelay: l.d }}
            >
              {l.ch}
            </span>
          ))}
        </h1>

        <p className="iv2-tag">SHOP • EAT • ENJOY</p>

        <div className="iv2-bar" aria-hidden="true">
          <i />
        </div>
      </div>

      <button
        type="button"
        className="iv2-skip"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
      >
        Skip
      </button>
    </div>
  );
}
