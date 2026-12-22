// PoEssential's logo, the four-link checkmark, drawn from the app's own geometry
// (overlay/scripts/brand-mark.mjs): four sockets (radius 15, hole 6, so a ring of radius 10.5 and
// width 9) joined by links of width 11, with a vertical gold gradient. The view box leaves a
// little room and is exactly 4:3, so 32x24 shaves no edge. Below 24px the app fills the holes.
// Decorative: the name always stands beside it. design/tools/og-image.html has the same drawing.
export function BrandMark() {
  return (
    <svg viewBox="4 18 112 84" width="32" height="24" aria-hidden="true">
      <linearGradient id="mark-gold" gradientUnits="userSpaceOnUse" x1="0" y1="19" x2="0" y2="101">
        <stop offset="0" stopColor="#F2D38C" />
        <stop offset="1" stopColor="#B8975A" />
      </linearGradient>
      <g fill="none" stroke="url(#mark-gold)" strokeWidth="9">
        <path d="M28 67L40 79M54 79L66 67M80 53L92 41" strokeWidth="11" />
        <circle cx="21" cy="60" r="10.5" />
        <circle cx="47" cy="86" r="10.5" />
        <circle cx="73" cy="60" r="10.5" />
        <circle cx="99" cy="34" r="10.5" />
      </g>
    </svg>
  );
}
