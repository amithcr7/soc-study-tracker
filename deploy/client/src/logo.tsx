import logoShield from "./assets/logo-shield.webp";

/**
 * CyberShield Academy logo: Amith's chosen glowing shield artwork
 * (purple-blue digital shield with radar pulse), cropped from the
 * full logo so the name text beside it stays readable at small sizes.
 */
export function ShieldLogo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <img
      src={logoShield}
      alt="CyberShield Academy logo"
      className={`${className} rounded-[22%] object-cover`}
      draggable={false}
    />
  );
}

/** Logo + academy name, used in headers and footers. */
export function BrandLockup(props: { subtitle?: string; logoClassName?: string; nameClassName?: string; subtitleClassName?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <ShieldLogo className={`${props.logoClassName ?? "h-10 w-10"} shrink-0 drop-shadow-[0_2px_8px_rgba(124,58,237,0.55)]`} />
      <span className="min-w-0 leading-tight">
        <span className={`block truncate font-bold ${props.nameClassName ?? "text-[15px] sm:text-[17px]"}`}>
          CyberShield Academy
        </span>
        {props.subtitle && (
          <span className={`block truncate text-xs text-[var(--dim)] ${props.subtitleClassName ?? ""}`}>{props.subtitle}</span>
        )}
      </span>
    </span>
  );
}
