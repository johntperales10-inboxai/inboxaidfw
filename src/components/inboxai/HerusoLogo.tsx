// Heruso AI "App Tile" logo: a slanted H whose bar shoots forward as an arrow,
// with an AI spark. The owner's chosen version for every use (light and dark mode):
// navy tile, light-blue gradient H, white spark.
export function HerusoLogo({ size = 24, className }: { size?: number; className?: string }) {
  const gid = `heruso-logo-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 220 220" className={className} role="img" aria-label="Heruso AI logo">
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="180" y2="180">
          <stop offset="0" stopColor="#9DBCFF" />
          <stop offset="1" stopColor="#5B8CFF" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="200" height="200" rx="46" fill="#141A2E" />
      <g transform="translate(110 110) scale(0.8) translate(-122 -100)">
        <g transform="skewX(-14) translate(26 0)">
          <g fill="none" stroke={`url(#${gid})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
            <path d="M60 46 L60 156" />
            <path d="M128 46 L128 156" />
            <path d="M60 101 L168 101" />
            <path d="M152 85 L170 101 L152 117" />
          </g>
        </g>
        <path fill="#FFFFFF" d="M186 36 Q189.08 46.92 200 50 Q189.08 53.08 186 64 Q182.92 53.08 172 50 Q182.92 46.92 186 36Z" />
      </g>
    </svg>
  );
}
