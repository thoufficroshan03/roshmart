export default function RoshMartLogo({ size = 32, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`rm-bg-${size}`} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="52%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#fc8019" />
        </linearGradient>
        <linearGradient id={`rm-bag-${size}`} x1="34" y1="40" x2="94" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id={`rm-spark-${size}`} x1="88" y1="18" x2="112" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
      </defs>

      <rect x="6" y="6" width="116" height="116" rx="30" fill={`url(#rm-bg-${size})`} />
      <rect x="9" y="9" width="110" height="110" rx="27" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />

      <path
        d="M46 44V37C46 27.611 53.611 20 63 20H65C74.389 20 82 27.611 82 37V44"
        stroke="#ffffff"
        strokeWidth="7.5"
        strokeLinecap="round"
      />

      <path
        d="M31 44H97L103.5 96C104.3 102.3 99.4 108 93 108H35C28.6 108 23.7 102.3 24.5 96L31 44Z"
        fill={`url(#rm-bag-${size})`}
      />

      <path
        d="M49 58H67.5C75.5 58 80.5 62.6 80.5 69.8C80.5 75.3 77.5 79.3 72.3 80.8L81.5 96H70.8L62.9 82H58.2V96H49V58ZM58.2 66.2V74.4H66.3C69.6 74.4 71.5 72.7 71.5 70.3C71.5 67.8 69.6 66.2 66.3 66.2H58.2Z"
        fill="#0f172a"
      />

      <path
        d="M100 16L103 25.5L112.5 28.5L103 31.5L100 41L97 31.5L87.5 28.5L97 25.5L100 16Z"
        fill={`url(#rm-spark-${size})`}
      />
    </svg>
  );
}
