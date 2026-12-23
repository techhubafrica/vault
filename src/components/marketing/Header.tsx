"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const links = [
  { href: "#features", label: "Features" },
  { href: "#security", label: "Security" },
  { href: "#developers", label: "Developers" },
  { href: "#how-it-works", label: "How it works" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background,box-shadow,border-color] duration-300 ${
        scrolled || open
          ? "border-b border-cyan/30 bg-midnight/70 shadow-[inset_0_-1px_0_rgb(228_196_138/0.35),0_18px_40px_-24px_rgb(0_0_0/0.8)] backdrop-blur-2xl"
          : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center lg:h-[4.5rem] justify-between px-5 sm:px-8">
        <a href="#top" aria-label="SecureVault home">
          <Logo />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="nav-link text-[14px] tracking-wide text-muted transition-colors hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/sign-in" className="rounded-lg px-3.5 py-2 text-sm text-ink/90 transition-colors hover:bg-white/5">
            Sign in
          </Link>
          <Link
            href="/get-started"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-[0_0_24px_-6px_#8d5a2c] transition hover:brightness-110"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            {open ? <path d="M3 3l12 12M15 3 3 15" /> : <path d="M2 5h14M2 9h14M2 13h14" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-line px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)} className="block py-3.5 text-lg text-ink/90">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-3">
            <Link href="/sign-in" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-line py-3 text-center text-base">
              Sign in
            </Link>
            <Link href="/get-started" onClick={() => setOpen(false)} className="flex-1 rounded-lg bg-primary py-3 text-center text-base font-medium">
              Get started
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
