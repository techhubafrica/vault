import { TRUST_ITEMS } from "./content";

export function TrustStrip() {
  return (
    <section aria-label="Capabilities" className="relative border-y border-cyan/20 bg-navy/40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent" aria-hidden="true" />
      <ul className="mx-auto grid max-w-7xl gap-px px-5 py-8 sm:grid-cols-2 sm:gap-x-8 sm:px-8 sm:py-10 lg:grid-cols-4 lg:gap-10 lg:py-14">
        {TRUST_ITEMS.map((it) => (
          <li key={it.title} className="py-3 lg:border-l lg:border-cyan/20 lg:pl-6 lg:first:border-l-0 lg:first:pl-0">
            <span className="mb-3 block h-px w-10 bg-gradient-to-r from-cyan via-jade/80 to-transparent" aria-hidden="true" />
            <p className="font-display text-lg font-medium tracking-tight text-ink">{it.title}</p>
            <p className="t-small mt-1.5 text-muted">{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
