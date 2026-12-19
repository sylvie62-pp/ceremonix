import Link from "next/link";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="16" r="9" fill="none" stroke="#4B2A7B" strokeWidth="3" />
      <circle cx="20" cy="16" r="9" fill="none" stroke="#E39B2B" strokeWidth="3" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-ink no-underline">
      <LogoMark />
      <span className="font-display text-[22px] font-extrabold">Ceremonix</span>
    </Link>
  );
}
