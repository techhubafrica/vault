"use client";

import { Portrait as Face } from "@/components/ui/Portrait";

export const IDENTITY_STYLES = [
  { id: "passport", name: "Passport" },
  { id: "national", name: "National ID" },
  { id: "driver", name: "Driver license" },
  { id: "company", name: "Company registration" },
  { id: "tax", name: "Tax identification" },
] as const;

export type IdentityStyle = (typeof IDENTITY_STYLES)[number]["id"];

export function inferIdentityStyle(title: string, design?: string): IdentityStyle {
  if (IDENTITY_STYLES.some((style) => style.id === design)) return design as IdentityStyle;
  if (/tax/i.test(title)) return "tax";
  if (/passport/i.test(title)) return "passport";
  if (/driver|licen/i.test(title)) return "driver";
  if (/regist|company|incorporat/i.test(title)) return "company";
  return "national";
}

function last4(value: string) {
  const compact = value.replace(/\s/g, "");
  return compact.slice(-4) || "••••";
}

function Portrait({ url, name, tone }: { url?: string; name: string; tone: "light" | "dark" }) {
  if (url) return <img src={url} alt="" className="h-full w-full object-cover" />;
  if (name && name !== "Name on record") return <Face name={name} className="h-full w-full" rounded="rounded-none" />;
  return (
    <div className={`grid h-full w-full place-items-center ${tone === "light" ? "bg-black/5 text-[#3d3428]" : "bg-white/10 text-white"}`}>
      <span className="text-2xl font-semibold">{(name || "?").slice(0, 1).toUpperCase()}</span>
    </div>
  );
}

function Compass() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 text-amber-200/90" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth="0.7" />
      <path d="M32 8v48M8 32h48M16 16l32 32M48 16 16 48" stroke="currentColor" strokeWidth="0.6" />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
    </svg>
  );
}

export function Credential({
  style,
  name,
  number,
  authority,
  expires,
  open,
  photoUrl,
}: {
  style: IdentityStyle;
  name: string;
  number: string;
  authority: string;
  expires: string;
  open: boolean;
  photoUrl?: string;
}) {
  const shown = open ? number || "—" : `•••• ${last4(number)}`;
  const who = name || "Name on record";

  if (style === "company" || style === "tax") {
    const tax = style === "tax";
    return (
      <div className={`overflow-hidden rounded-2xl border shadow-[0_18px_40px_rgb(0_0_0/0.28)] ${tax ? "border-[#d7e3d4] bg-[#f4f7f1]" : "border-[#e4dccf] bg-[#f7f3ea]"} text-[#2c261f]`}>
        <div className={`flex items-center justify-between px-5 py-3 text-[11px] uppercase tracking-[0.16em] ${tax ? "bg-[#1f6b45] text-white" : "border-b border-[#e4dccf] text-[#7a6d5d]"}`}>
          <span>{tax ? "Revenue record" : "Company register"}</span>
          <span>Northwind Studio</span>
        </div>
        <div className="grid gap-4 px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="font-serif text-2xl tracking-tight">{tax ? "Tax identification" : "Certificate of registration"}</p>
            <p className="mt-2 text-sm text-[#5c5348]">{who}</p>
            <p className="mt-4 font-mono text-lg tracking-[0.14em]">{shown}</p>
            <p className="mt-3 text-xs text-[#7a6d5d]">{authority || (tax ? "Lagos Inland Revenue" : "Corporate Affairs Commission")}</p>
            {expires && <p className="mt-1 text-xs text-[#7a6d5d]">Expires {expires}</p>}
          </div>
          <div className="h-20 w-20 overflow-hidden rounded-full border border-[#d9d0c1]">
            {photoUrl ? <Portrait url={photoUrl} name={who} tone="light" /> : <div className="grid h-full place-items-center text-[#8a7b68]"><Compass /></div>}
          </div>
        </div>
      </div>
    );
  }

  if (style === "driver") {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1d3f66] via-[#16324f] to-[#0e2438] text-white shadow-[0_18px_40px_rgb(0_0_0/0.32)]">
        <div className="flex items-center justify-between px-5 pt-4 text-[10px] uppercase tracking-[0.2em] text-cyan">
          <span>Driver license</span>
          <span>Northwind Studio</span>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 px-5 py-4">
          <div className="h-28 overflow-hidden rounded-lg border border-white/15">
            <Portrait url={photoUrl} name={who} tone="dark" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{who}</p>
            <p className="mt-2 font-mono text-sm tracking-[0.16em]">{shown}</p>
            <p className="mt-2 text-xs text-white/70">{authority || "Lagos State licensing office"}</p>
            <p className="mt-1 text-xs text-white/70">{expires ? `Expires ${expires}` : "Class B"}</p>
          </div>
        </div>
        <div className="mx-5 mb-4 h-8 opacity-50" style={{ backgroundImage: "repeating-linear-gradient(90deg, white 0 1px, transparent 1px 4px)" }} />
      </div>
    );
  }

  if (style === "passport") {
    return (
      <div className="overflow-hidden rounded-2xl border border-amber-200/30 bg-gradient-to-br from-[#0c2454] via-[#0a1c40] to-[#071428] text-amber-50 shadow-[0_18px_40px_rgb(0_0_0/0.35)]">
        <div className="flex items-center justify-between border-b border-amber-200/20 px-5 py-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-200">Passport</p>
          <Compass />
        </div>
        <div className="grid grid-cols-[6.2rem_minmax(0,1fr)] gap-4 px-5 py-4">
          <div className="h-32 overflow-hidden rounded-sm border border-amber-200/30">
            <Portrait url={photoUrl} name={who} tone="dark" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-amber-200/70">Travel document</p>
            <p className="mt-1 truncate text-lg font-semibold">{who}</p>
            <p className="mt-2 font-mono text-sm tracking-[0.18em]">{shown}</p>
            <p className="mt-2 text-xs text-amber-100/70">{authority || "Nigeria Immigration Service"}</p>
            <p className="mt-1 text-xs text-amber-100/70">{expires ? `Expires ${expires}` : " "}</p>
          </div>
        </div>
        <p className="truncate bg-black/25 px-5 py-2 font-mono text-[10px] tracking-[0.18em] text-amber-100/80">
          P&lt;NGA&lt;&lt;{who.toUpperCase().replace(/\s+/g, "<")}&lt;&lt;{last4(number)}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-cyan/25 bg-gradient-to-br from-[#12324c] to-[#0b1b2b] text-white shadow-[0_18px_40px_rgb(0_0_0/0.32)]">
      <div className="flex items-center justify-between px-5 pt-4 text-[10px] uppercase tracking-[0.2em] text-cyan">
        <span>Identity card</span>
        <span>Nigeria</span>
      </div>
      <div className="grid grid-cols-[6.2rem_minmax(0,1fr)] gap-4 px-5 py-4">
        <div className="h-28 overflow-hidden rounded-lg border border-white/15 bg-[radial-gradient(circle_at_30%_20%,rgb(255_255_255/0.16),transparent_55%)]">
          <Portrait url={photoUrl} name={who} tone="dark" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{who}</p>
          <p className="mt-2 font-mono text-sm tracking-[0.16em]">{shown}</p>
          <p className="mt-2 text-xs text-white/65">{authority || "National Identity Management"}</p>
          <p className="mt-1 text-xs text-white/65">{expires}</p>
        </div>
      </div>
    </div>
  );
}
