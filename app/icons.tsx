// The line icons used on more than one page.
const line = {
  viewBox: "0 0 16 16",
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function DownloadIcon() {
  return (
    <svg width="20" height="20" strokeWidth="2" {...line}>
      <path d="M8 2v8" />
      <path d="M4.5 7L8 10.5 11.5 7" />
      <path d="M3 13.5h10" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg width="16" height="16" strokeWidth="1.8" {...line}>
      <path d="M3 8h10" />
      <path d="M9 4l4 4-4 4" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg width="20" height="20" strokeWidth="2" {...line}>
      <path d="M8 10V2" />
      <path d="M4.8 4.8L8 1.8l3.2 3" />
      <path d="M3 8.5v5h10v-5" />
    </svg>
  );
}
