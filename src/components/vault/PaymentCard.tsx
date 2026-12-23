"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import {
  facePan,
  networkById,
  type CardDesign,
  type CardNetwork,
  type MarkTone,
  type NetworkId,
  type Pattern,
  NETWORKS,
} from "./card-designs";

function safeId(prefix: string, raw: string) {
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
}

export function NetworkMark({ network, tone, className }: { network: NetworkId; tone: MarkTone; className?: string }) {
  const clip = safeId("mark", useId());
  const fill = tone === "dark" ? "#1a1f71" : tone === "gold" ? "#f3e2b5" : "#ffffff";
  const svg = "h-full w-auto";
  const box = className ?? "inline-flex h-full items-center";

  if (network === "mastercard") {
    return (
      <span className={box}>
        <svg viewBox="0 0 46 28" className={svg} aria-hidden="true">
          <defs>
            <clipPath id={clip}>
              <circle cx="28" cy="14" r="11" />
            </clipPath>
          </defs>
          <circle cx="16" cy="14" r="11" fill="#EB001B" />
          <circle cx="28" cy="14" r="11" fill="#F79E1B" />
          <circle cx="16" cy="14" r="11" fill="#FF5F00" clipPath={`url(#${clip})`} />
        </svg>
      </span>
    );
  }

  if (network === "maestro") {
    return (
      <span className={box}>
        <svg viewBox="0 0 78 32" className={svg} aria-hidden="true">
          <defs>
            <clipPath id={clip}>
              <circle cx="26" cy="13" r="9" />
            </clipPath>
          </defs>
          <circle cx="14" cy="13" r="9" fill="#0099DF" />
          <circle cx="26" cy="13" r="9" fill="#ED0006" />
          <circle cx="14" cy="13" r="9" fill="#6C6BBD" clipPath={`url(#${clip})`} />
          <text x="40" y="18" fill={tone === "dark" ? "#102033" : fill} fontFamily="Arial, Helvetica, sans-serif" fontSize="11" fontStyle="italic" fontWeight="700">
            maestro
          </text>
        </svg>
      </span>
    );
  }

  if (network === "visa") {
    return (
      <span className={box}>
        <svg viewBox="0 0 72 24" className={svg} aria-hidden="true">
          <text x="36" y="18" textAnchor="middle" fill={fill} fontFamily="Arial, Helvetica, sans-serif" fontSize="20" fontStyle="italic" fontWeight="800" letterSpacing="-0.8">
            VISA
          </text>
        </svg>
      </span>
    );
  }

  if (network === "amex") {
    return (
      <span className={box}>
        <svg viewBox="0 0 86 32" className={svg} aria-hidden="true">
          <rect x="0.8" y="0.8" width="84.4" height="30.4" rx="2" fill="#1F72CD" stroke="#ffffff" strokeWidth="1" />
          <text x="43" y="13" textAnchor="middle" fill="#ffffff" fontFamily="Arial, Helvetica, sans-serif" fontSize="8" fontWeight="700" letterSpacing="1.4">
            AMERICAN
          </text>
          <text x="43" y="24" textAnchor="middle" fill="#ffffff" fontFamily="Arial, Helvetica, sans-serif" fontSize="8" fontWeight="700" letterSpacing="1.2">
            EXPRESS
          </text>
        </svg>
      </span>
    );
  }

  if (network === "discover") {
    return (
      <span className={box}>
        <svg viewBox="0 0 118 28" className={svg} aria-hidden="true">
          <text x="0" y="20" fill="#ff6000" fontFamily="Arial, Helvetica, sans-serif" fontSize="16" fontStyle="italic" fontWeight="800" letterSpacing="-0.4">
            DISCOVER
          </text>
          <circle cx="104" cy="14" r="9" fill="#ff6000" />
          <circle cx="104" cy="14" r="4.2" fill="#ffffff" />
        </svg>
      </span>
    );
  }

  if (network === "unionpay") {
    return (
      <span className={box}>
        <svg viewBox="0 0 92 28" className={svg} aria-hidden="true">
          <path d="M4 22c6-12 10-12 14 0" fill="none" stroke="#e21836" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 22c6-12 10-12 14 0" fill="none" stroke="#00447c" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 22c6-12 10-12 14 0" fill="none" stroke="#007b84" strokeWidth="3" strokeLinecap="round" />
          <text x="46" y="19" fill={fill} fontFamily="Arial, Helvetica, sans-serif" fontSize="10" fontWeight="700">
            UnionPay
          </text>
        </svg>
      </span>
    );
  }

  if (network === "jcb") {
    return (
      <span className={box}>
        <svg viewBox="0 0 54 28" className={svg} aria-hidden="true">
          <rect width="16" height="28" rx="2" fill="#0E4C96" />
          <rect x="19" width="16" height="28" rx="2" fill="#E10600" />
          <rect x="38" width="16" height="28" rx="2" fill="#00A650" />
          <text x="8" y="18" textAnchor="middle" fill="#ffffff" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="800">
            J
          </text>
          <text x="27" y="18" textAnchor="middle" fill="#ffffff" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="800">
            C
          </text>
          <text x="46" y="18" textAnchor="middle" fill="#ffffff" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="800">
            B
          </text>
        </svg>
      </span>
    );
  }

  if (network === "diners") {
    return (
      <span className={box}>
        <svg viewBox="0 0 86 28" className={svg} aria-hidden="true">
          <circle cx="14" cy="14" r="12" fill="#0A4F8A" />
          <circle cx="10" cy="14" r="6" fill="#ffffff" />
          <circle cx="18" cy="14" r="6" fill="#ffffff" />
          <circle cx="14" cy="14" r="3.2" fill="#0A4F8A" />
          <text x="32" y="17" fill={fill} fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="700" letterSpacing="0.6">
            DINERS
          </text>
        </svg>
      </span>
    );
  }

  if (network === "verve") {
    return (
      <span className={box}>
        <svg viewBox="0 0 72 28" className={svg} aria-hidden="true">
          <text x="0" y="18" fill={tone === "dark" ? "#0b6b3a" : "#f5c451"} fontFamily="Arial, Helvetica, sans-serif" fontSize="16" fontWeight="800">
            verve
          </text>
          <path d="M4 23c12-6 28-6 46 0" fill="none" stroke="#f5c451" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (network === "rupay") {
    const word = tone === "dark" ? "#0b3a82" : "#ffffff";
    return (
      <span className={box}>
        <svg viewBox="0 0 78 28" className={svg} aria-hidden="true">
          <text x="0" y="19" fontFamily="Arial, Helvetica, sans-serif" fontSize="16" fontWeight="800">
            <tspan fill="#f47920">Ru</tspan>
            <tspan fill={word}>Pay</tspan>
          </text>
        </svg>
      </span>
    );
  }

  return (
    <span className={box}>
      <svg viewBox="0 0 52 28" className={svg} aria-hidden="true">
        <rect width="52" height="28" rx="8" fill={tone === "dark" ? "#111111" : "#111111"} />
        <text x="26" y="19" textAnchor="middle" fill="#ffe14a" fontFamily="Arial, Helvetica, sans-serif" fontSize="14" fontWeight="800">
          elo
        </text>
      </svg>
    </span>
  );
}

function PatternLayer({ kind, color }: { kind: Pattern; color: string }) {
  const id = safeId("pat", useId());
  if (kind === "plain") return null;
  if (kind === "brush") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-50 mix-blend-soft-light"
        style={{ backgroundImage: "repeating-linear-gradient(102deg, transparent 0 2px, rgb(255 255 255 / 0.45) 2px 3px)" }}
      />
    );
  }
  if (kind === "carbon") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent 0 2px, rgb(255 255 255 / 0.05) 2px 3px), repeating-linear-gradient(-45deg, transparent 0 2px, rgb(0 0 0 / 0.35) 2px 3px)",
        }}
      />
    );
  }
  if (kind === "mesh") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 20%, rgb(255 255 255 / 0.28), transparent 36%), radial-gradient(circle at 90% 0%, rgb(255 255 255 / 0.16), transparent 32%)",
        }}
      />
    );
  }
  if (kind === "waves") {
    return (
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
        <path d="M-10 46c30-16 50-16 80 0s50 16 80 0 50-16 80 0 50 16 80 0" fill="none" stroke={color} strokeWidth="1.2" />
        <path d="M-10 62c30-16 50-16 80 0s50 16 80 0 50-16 80 0 50 16 80 0" fill="none" stroke={color} strokeWidth="1.2" />
        <path d="M-10 78c30-16 50-16 80 0s50 16 80 0 50-16 80 0 50 16 80 0" fill="none" stroke={color} strokeWidth="1.2" />
      </svg>
    );
  }
  if (kind === "diamond") {
    return (
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
        <defs>
          <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M11 1 L21 11 L11 21 L1 11 Z" fill="none" stroke={color} strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    );
  }
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="16" cy="16" r="11" fill="none" stroke={color} strokeWidth="0.7" />
          <circle cx="0" cy="0" r="11" fill="none" stroke={color} strokeWidth="0.7" />
          <circle cx="32" cy="32" r="11" fill="none" stroke={color} strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function Chip({ tone }: { tone: "gold" | "silver" }) {
  const id = safeId("chip", useId());
  const a = tone === "gold" ? "#f8e7b0" : "#f4f7fb";
  const b = tone === "gold" ? "#a8843a" : "#8d99a8";
  return (
    <svg viewBox="0 0 46 34" className="h-[11cqw] w-[14.5cqw]" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.45" stopColor="#fff8e4" />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect x="0.6" y="0.6" width="44.8" height="32.8" rx="5" fill={`url(#${id})`} stroke="rgb(0 0 0 / 0.28)" />
      <path d="M0 12h46M0 22h46M15 0v34M31 0v34" stroke="rgb(0 0 0 / 0.28)" strokeWidth="0.8" />
    </svg>
  );
}

function Contactless() {
  return (
    <svg viewBox="0 0 24 24" className="h-[8cqw] w-[8cqw] opacity-80" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M8.2 16.8c2.4-2.2 2.4-7.4 0-9.6" strokeLinecap="round" />
      <path d="M12 19c3.6-3.2 3.6-10.8 0-14" strokeLinecap="round" />
      <path d="M15.8 20.6c4.8-4.2 4.8-13 0-17.2" strokeLinecap="round" />
    </svg>
  );
}

function Holo() {
  return (
    <span
      className="inline-block h-[9cqw] w-[7cqw] rounded-[1.4cqw] opacity-90 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)]"
      style={{ background: "conic-gradient(from 30deg, #7ee8ff, #d9b3ff, #ffe08a, #9dffc7, #7ee8ff)" }}
      aria-hidden="true"
    />
  );
}

type FaceProps = {
  design: CardDesign;
  pan: string;
  holder: string;
  expiry: string;
  cvv?: string;
  masked?: boolean;
  cvvOpen?: boolean;
  decorative?: boolean;
};

function shellStyle(design: CardDesign): CSSProperties {
  return {
    background: design.bg,
    color: design.color,
    boxShadow: design.edge ? `inset 0 0 0 1px ${design.edge}` : "inset 0 0 0 1px rgb(255 255 255 / 0.16)",
  };
}

function CardFront({ design, pan, holder, expiry, masked, decorative }: FaceProps) {
  const network = networkById(design.network);
  const number = facePan(pan, network.groups, network.pan, !!masked);
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={shellStyle(design)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${network.name} ${design.name}`}
      aria-hidden={decorative || undefined}
    >
      {design.band && <span className="absolute bottom-0 left-0 top-0 w-[2.2cqw]" style={{ background: design.band }} />}
      <PatternLayer kind={design.pattern} color={design.color} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(115deg, rgb(255 255 255 / 0.28), transparent 32%, transparent 62%, rgb(255 255 255 / 0.08))" }}
      />
      <div className="relative flex h-full flex-col justify-between p-[6.2cqw]" style={{ paddingLeft: design.band ? "8cqw" : undefined }}>
        <div className="flex items-start justify-between gap-[3cqw]">
          <div className="flex items-center gap-[2.4cqw]">
            <Chip tone={design.chip} />
            <Contactless />
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[2.7cqw] font-semibold uppercase tracking-[0.22em]">{design.name}</p>
            <p className="mt-[0.8cqw] text-[2.15cqw] tracking-[0.14em]" style={{ color: design.muted }}>
              {network.name}
            </p>
          </div>
        </div>
        <p
          className="flex justify-between gap-[2cqw] font-mono text-[5.2cqw] tracking-[0.12em]"
          style={{ textShadow: design.mark === "dark" ? "0 1px 0 rgb(255 255 255 / 0.65)" : "0 1px 0 rgb(255 255 255 / 0.25), 0 -1px 0 rgb(0 0 0 / 0.45)" }}
        >
          {number.split(" ").filter(Boolean).map((group, index) => (
            <span key={`${index}-${group}`} className="tabular-nums">
              {group}
            </span>
          ))}
        </p>
        <div className="flex items-end justify-between gap-[3cqw]">
          <div className="min-w-0">
            <p className="text-[2cqw] uppercase tracking-[0.18em]" style={{ color: design.muted }}>
              Card holder
            </p>
            <p className="truncate text-[3.25cqw] font-medium uppercase tracking-[0.12em]">{holder || "Your name"}</p>
            <p className="mt-[1.2cqw] font-mono text-[2.7cqw] tracking-[0.16em]">{expiry || "MM / YY"}</p>
          </div>
          <div className="flex shrink-0 items-center gap-[2cqw]">
            {design.holo && <Holo />}
            <NetworkMark network={design.network} tone={design.mark} className="inline-flex h-[11cqw] items-center" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CardBack({ design, decorative }: FaceProps) {
  const network = networkById(design.network);
  return (
    <div className="relative h-full w-full overflow-hidden" style={shellStyle(design)} aria-hidden={decorative || undefined}>
      <div className="h-[14cqw] bg-black/90" />
      <div className="flex h-[calc(100%-14cqw)] flex-col justify-between px-[6cqw] py-[4cqw]">
        <div className="flex items-stretch justify-end gap-[2.4cqw]">
          <div className="h-[10cqw] flex-1 rounded-[0.8cqw] bg-white/90" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 6px, rgb(180 180 180 / 0.7) 6px 7px)" }} />
        </div>
        <p className="max-w-[70cqw] text-[2.2cqw] leading-snug" style={{ color: design.muted }}>
          Stored card. Security codes and PINs are not kept in the vault.
        </p>
        <div className="flex items-end justify-between">
          <p className="text-[2.3cqw] uppercase tracking-[0.16em]" style={{ color: design.muted }}>
            {network.name} · {design.name}
          </p>
          <NetworkMark network={design.network} tone={design.mark} className="inline-flex h-[8cqw] items-center" />
        </div>
      </div>
    </div>
  );
}

export function PaymentCard({ design, pan, holder, expiry, masked, decorative, className }: FaceProps & { className?: string }) {
  return (
    <div className={`@container w-full ${className ?? ""}`}>
      <div className="relative aspect-[1.586/1] overflow-hidden rounded-[1.25rem] shadow-[0_18px_44px_rgb(0_0_0/0.38)]">
        <CardFront design={design} pan={pan} holder={holder} expiry={expiry} masked={masked} decorative={decorative} />
      </div>
    </div>
  );
}

export function BankAccountCard({
  bank,
  name,
  number,
  open,
  decorative,
}: {
  bank: string;
  name: string;
  number: string;
  open?: boolean;
  decorative?: boolean;
}) {
  const last = number.replace(/\D/g, "").slice(-4) || "••••";
  const shown = open ? number || "—" : `•••• •••• ${last}`;
  return (
    <div className="@container w-full" aria-hidden={decorative || undefined}>
      <div
        className="relative aspect-[1.7/1] w-full overflow-hidden rounded-[1.25rem] shadow-[0_18px_44px_rgb(0_0_0/0.38)]"
        style={{ background: "linear-gradient(155deg, #16324e 0%, #0c1c2e 55%, #10283d 100%)", color: "#f8fafc" }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 80% 0%, rgb(228 196 138 / 0.45), transparent 42%)" }} />
        <div className="relative flex h-full flex-col justify-between p-[6cqw]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[2.3cqw] uppercase tracking-[0.22em] text-cyan">Bank account</p>
              <p className="mt-[1.2cqw] text-[4.4cqw] font-semibold tracking-tight">{bank || "Bank"}</p>
            </div>
            <span className="h-[8cqw] w-[12cqw] rounded-[1cqw] bg-gradient-to-br from-[#f3e2b3] to-[#b08948]" />
          </div>
          <p className="font-mono text-[5cqw] tracking-[0.16em]">{shown}</p>
          <div className="flex items-end justify-between gap-[3cqw]">
            <p className="min-w-0 truncate text-[3.1cqw] uppercase tracking-[0.14em]">{name || "Account name"}</p>
            <p className="text-[2.2cqw] uppercase tracking-[0.16em] text-white/60">Operating</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const control =
  "rounded-lg border border-line bg-navy/80 px-2.5 py-1.5 text-xs text-soft hover:text-ink";

export function InteractivePaymentCard({
  design,
  pan,
  holder,
  expiry,
  panOpen,
  copied,
  panKey,
  resetKey,
  onReveal,
  onCopy,
}: FaceProps & {
  panOpen: boolean;
  copied: string | null;
  panKey: string;
  resetKey: string;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const network = networkById(design.network);
  useEffect(() => {
    setFlipped(false);
  }, [resetKey]);

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="@container w-full [perspective:1400px]">
        <div className={`vx-card-turn relative aspect-[1.586/1] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
          <div className="vx-card-face absolute inset-0 overflow-hidden rounded-[1.35rem] shadow-[0_24px_54px_rgb(0_0_0/0.42)]">
            <CardFront design={design} pan={pan} holder={holder} expiry={expiry} masked={!panOpen} />
          </div>
          <div className="vx-card-face absolute inset-0 overflow-hidden rounded-[1.35rem] shadow-[0_24px_54px_rgb(0_0_0/0.42)] [transform:rotateY(180deg)]">
            <CardBack design={design} pan={pan} holder={holder} expiry={expiry} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setFlipped((on) => !on)} className={control}>
          {flipped ? "Show front" : "Show back"}
        </button>
        <button type="button" onClick={() => onReveal(panKey, "Number")} className={control}>
          {panOpen ? "Hide number" : "Reveal number"}
        </button>
        <button type="button" onClick={() => onCopy(panKey, pan)} className={control}>
          {copied === panKey ? "Copied" : "Copy number"}
        </button>
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {network.name} {design.name} · {network.pan} digits · security codes are not stored
      </p>
    </div>
  );
}

export function InteractiveBankCard({
  bank,
  name,
  number,
  open,
  secret,
  copied,
  numberKey,
  onReveal,
  onCopy,
}: {
  bank: string;
  name: string;
  number: string;
  open: boolean;
  secret?: boolean;
  copied: string | null;
  numberKey: string;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
}) {
  return (
    <div className="mx-auto w-full max-w-lg">
      <BankAccountCard bank={bank} name={name} number={number} open={open} />
      <div className="mt-3 flex flex-wrap gap-2">
        {secret && (
          <button type="button" onClick={() => onReveal(numberKey, "Account number")} className={control}>
            {open ? "Hide number" : "Reveal number"}
          </button>
        )}
        <button type="button" onClick={() => onCopy(numberKey, number)} className={control}>
          {copied === numberKey ? "Copied" : "Copy number"}
        </button>
      </div>
    </div>
  );
}

export function CardStudio({
  networkId,
  designId,
  pan,
  holder,
  expiry,
  masked,
  onNetwork,
  onDesign,
}: {
  networkId: NetworkId;
  designId: string;
  pan: string;
  holder: string;
  expiry: string;
  masked?: boolean;
  onNetwork: (id: NetworkId) => void;
  onDesign: (id: string) => void;
}) {
  const network = networkById(networkId);
  const design = network.designs.find((entry) => entry.id === designId) ?? network.designs[0];
  return (
    <div className="space-y-4">
      <div className="mx-auto w-full max-w-md">
        <PaymentCard design={design} pan={pan} holder={holder || "Your name"} expiry={expiry || "MM / YY"} masked={masked} />
      </div>
      <div>
        <p className="text-sm text-soft">Network</p>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {NETWORKS.map((entry) => {
            const on = entry.id === network.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={on}
                onClick={() => onNetwork(entry.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-2 ${on ? "border-cyan/50 bg-cyan/10 text-ink" : "border-line text-muted hover:text-ink"}`}
              >
                <span className="grid h-7 w-14 place-items-center rounded-md bg-black/50 px-1">
                  <NetworkMark network={entry.id} tone="light" className="inline-flex h-4 max-w-12 items-center" />
                </span>
                <span className="text-xs">{entry.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="text-sm text-soft">Design</p>
        <p className="mt-1 text-xs text-muted">The {network.name} cards people actually carry.</p>
        <div className="mt-2 flex gap-3 overflow-x-auto pb-2">
          {network.designs.map((entry) => {
            const on = entry.id === design.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={on}
                onClick={() => onDesign(entry.id)}
                className={`w-44 shrink-0 rounded-2xl p-1 text-left ${on ? "ring-2 ring-cyan" : "opacity-80 hover:opacity-100"}`}
              >
                <PaymentCard design={entry} pan={pan} holder={holder || "Your name"} expiry={expiry || "MM / YY"} masked={masked} decorative />
                <span className="mt-1.5 block text-center text-xs text-soft">{entry.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function networkOf(design: CardDesign): CardNetwork {
  return networkById(design.network);
}
