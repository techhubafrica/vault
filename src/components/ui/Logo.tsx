export function LogoMark({ className = "h-7 w-7", id = "lm" }: { className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff1d2" />
          <stop offset="0.45" stopColor="#e4c48a" />
          <stop offset="1" stopColor="#8d5a2c" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5 4.5 6.8v8.1c0 7 4.8 12.2 11.5 14.6 6.7-2.4 11.5-7.6 11.5-14.6V6.8L16 2.5Z"
        stroke={`url(#${id})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="13.5" r="3.4" stroke={`url(#${id})`} strokeWidth="1.8" />
      <path d="M16 16.9v5" stroke={`url(#${id})`} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid place-items-center">
        <span className="absolute inset-[-6px] rounded-full bg-primary/25 blur-md" aria-hidden="true" />
        <LogoMark className="relative h-7 w-7 drop-shadow-[0_0_10px_rgb(228_196_138/0.45)]" />
      </span>
      <span className="font-display text-[1.15rem] font-medium tracking-tight">SecureVault</span>
    </span>
  );
}
