import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function AuthShell({
  title,
  lede,
  wide,
  children,
}: {
  title: string;
  lede: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 -translate-x-1/2" aria-hidden="true">
        <div className="aurora opacity-50" />
      </div>
      <div className="pointer-events-none absolute left-1/2 top-24 h-64 w-[min(40rem,90vw)] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 right-[12%] h-48 w-48 rounded-full bg-jade/10 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-dvh max-w-7xl flex-col px-5 py-6 sm:px-8">
        <Link href="/" aria-label="SecureVault home" className="inline-flex w-fit">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className={`cine-card cine-card-center w-full rounded-3xl px-6 py-8 sm:px-8 sm:py-10 ${wide ? "max-w-xl" : "max-w-md"}`}>
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-white/[0.03] px-3 py-1 font-mono text-[11px] tracking-wide text-cyan">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan" aria-hidden="true" />
              Local preview
            </p>
            <h1 className="font-display mt-4 text-[2rem] font-medium tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{lede}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
