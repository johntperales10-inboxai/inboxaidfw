// Heruso AI "App Tile" logo: a slanted H whose bar shoots forward as an arrow,
// with an AI spark, cut out of a rounded square tile.
// Light mode: blue tile with a navy mark. Dark mode: white tile with a black mark.
export function HerusoLogo({ size = 24, className }: { size?: number; className?: string }) {
  const gid = `heruso-tile-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 220 220" className={className} role="img" aria-label="Heruso AI logo">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9DBCFF" />
          <stop offset="1" stopColor="#5B8CFF" />
        </linearGradient>
      </defs>
      <rect className="dark:hidden" x="10" y="10" width="200" height="200" rx="46" fill={`url(#${gid})`} />
      <rect className="hidden dark:block" x="10" y="10" width="200" height="200" rx="46" fill="#FFFFFF" />
      <g transform="translate(110 110) scale(0.8) translate(-122 -100)">
        <g transform="skewX(-14) translate(26 0)">
          <g
            className="stroke-[#0b1533] dark:stroke-black"
            fill="none"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M60 46 L60 156" />
            <path d="M128 46 L128 156" />
            <path d="M60 101 L168 101" />
            <path d="M152 85 L170 101 L152 117" />
          </g>
        </g>
        <path
          className="fill-[#0b1533] dark:fill-black"
          d="M186 36 Q189.08 46.92 200 50 Q189.08 53.08 186 64 Q182.92 53.08 172 50 Q182.92 46.92 186 36Z"
        />
      </g>
    </svg>
  );
}
