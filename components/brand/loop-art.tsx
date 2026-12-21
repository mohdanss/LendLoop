/**
 * Decorative brand art: oversized interlocked loops echoing the logo.
 * Purely ornamental (aria-hidden); never carries meaning.
 */
export function LoopArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 520 520"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="la1" x1="60" y1="40" x2="320" y2="420" gradientUnits="userSpaceOnUse">
          <stop stopColor="#14C8EA" />
          <stop offset="1" stopColor="#4289E8" />
        </linearGradient>
        <linearGradient id="la2" x1="200" y1="120" x2="480" y2="500" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4289E8" />
          <stop offset="1" stopColor="#7C4DDB" />
        </linearGradient>
        <clipPath id="la-low">
          <rect x="0" y="300" width="520" height="260" />
        </clipPath>
      </defs>
      <rect x="226" y="140" width="210" height="330" rx="105" stroke="url(#la2)" strokeWidth="44" />
      <rect x="84" y="62" width="210" height="330" rx="105" stroke="url(#la1)" strokeWidth="44" />
      <g clipPath="url(#la-low)">
        <rect x="226" y="140" width="210" height="330" rx="105" stroke="url(#la2)" strokeWidth="44" />
      </g>
    </svg>
  );
}
