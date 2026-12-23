import { useId } from "react";

/**
 * SOCShield Academy logo: a gradient shield with a bold check and
 * circuit nodes (the SOC "watching the network" mark). Inline SVG so it
 * stays sharp at every size, in light and dark mode.
 */
export function ShieldLogo({ className = "h-10 w-10" }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `shield-grad-${uid}`;
  const shineId = `shield-shine-${uid}`;
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="SOCShield Academy logo">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Shield body */}
      <path
        d="M32 3 54 10.5V29c0 14.5-9.4 25.4-22 32C19.4 54.4 10 43.5 10 29V10.5L32 3z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M32 3 54 10.5V29c0 14.5-9.4 25.4-22 32C19.4 54.4 10 43.5 10 29V10.5L32 3z"
        fill={`url(#${shineId})`}
      />
      {/* Inner shield outline */}
      <path
        d="M32 9.5 48 15v14c0 11-6.8 19.4-16 24.5C22.8 48.4 16 40 16 29V15l16-5.5z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Circuit nodes */}
      <circle cx="32" cy="17" r="2.4" fill="#ffffff" />
      <path d="M32 19.5v4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      {/* Bold check */}
      <path
        d="M21.5 32.5 28.5 39.5 43 24.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Logo + academy name, used in headers and footers. */
export function BrandLockup(props: { subtitle?: string; logoClassName?: string; nameClassName?: string; subtitleClassName?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <ShieldLogo className={`${props.logoClassName ?? "h-10 w-10"} shrink-0 drop-shadow-[0_2px_6px_rgba(8,145,178,0.45)]`} />
      <span className="min-w-0 leading-tight">
        <span className={`block truncate font-bold ${props.nameClassName ?? "text-[15px] sm:text-[17px]"}`}>
          SOCShield Academy
        </span>
        {props.subtitle && (
          <span className={`block truncate text-xs text-[var(--dim)] ${props.subtitleClassName ?? ""}`}>{props.subtitle}</span>
        )}
      </span>
    </span>
  );
}
