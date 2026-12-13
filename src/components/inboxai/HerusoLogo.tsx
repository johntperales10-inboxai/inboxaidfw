// Heruso AI "App Tile" logo: a slanted H whose bar shoots forward as an arrow,
// with an AI spark, cut out of a rounded square tile.
export const LOGO_TILE_FROM = "#9DBCFF";
export const LOGO_TILE_TO = "#5B8CFF";
export const LOGO_MARK = "#0b1533";

export function HerusoLogo({ size = 24, className }: { size?: number; className?: string }) {
  const gid = `heruso-tile-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      className={className}
      role="img"
      aria-label="Heruso AI logo"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={LOGO_TILE_FROM} />
          <stop offset="1" stopColor={LOGO_TILE_TO} />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="200" height="200" rx="46" fill={`url(#${gid})`} />
      <g transform="translate(110 110) scale(0.8) translate(-122 -100)">
        <g transform="skewX(-14) translate(26 0)">
          <g fill="none" stroke={LOGO_MARK} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
            <path d="M60 46 L60 156" />
            <path d="M128 46 L128 156" />
            <path d="M60 101 L168 101" />
            <path d="M152 85 L170 101 L152 117" />
          </g>
        </g>
        <path
          fill={LOGO_MARK}
          d="M186 36 Q189.08 46.92 200 50 Q189.08 53.08 186 64 Q182.92 53.08 172 50 Q182.92 46.92 186 36Z"
        />
      </g>
    </svg>
  );
}
