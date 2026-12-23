"use client";

import { useEffect, useState } from "react";
import { Portrait } from "@/components/ui/Portrait";
import { MEMBERS, ORG, type Env, type VaultItem } from "./data";
import { BreachPanel, RecoveryDrillPanel } from "./rooms";

const SPENT_KEY = "sv-demo-spent";

const ENV_TONE: Record<Env, string> = {
  Development: "text-success border-success/40 bg-success/10",
  Staging: "text-warning border-warning/40 bg-warning/10",
  Production: "text-danger border-danger/40 bg-danger/10",
};

export type ChamberHandoff = {
  id: string;
  itemId: string;
  title: string;
  to: string;
  window: string;
  revoked: boolean;
};

export type ChamberWitness = {
  id: string;
  itemId: string;
  title: string;
  label: string;
  who: string;
  kind?: "reveal" | "copy";
};

function readSpent() {
  if (typeof sessionStorage === "undefined") return [] as string[];
  try {
    const parsed = JSON.parse(sessionStorage.getItem(SPENT_KEY) || "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

function Star({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} aria-hidden="true">
      <path d="M8 1.8 9.7 6h4.5L11.1 8.6 12.4 13 8 10.4 3.6 13l1.3-4.4L1.8 6h4.5L8 1.8Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function NoteList({
  items,
  selectedId,
  onOpen,
  onToggleFav,
}: {
  items: VaultItem[];
  selectedId: string | null;
  onOpen: (item: VaultItem) => void;
  onToggleFav: (item: VaultItem) => void;
}) {
  if (items.length === 0) return <p className="px-3 py-10 text-center text-sm text-muted">No items match this view.</p>;
  return (
    <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-4" role="list">
      {items.map((item, index) => {
        const active = item.id === selectedId;
        const recovery = item.kind === "recovery";
        const count = (item.fields[0]?.value ?? "").split("\n").filter((line) => line.trim()).length;
        return (
          <li key={item.id} className="vx-in" style={{ ["--i" as string]: String(index) }}>
            <div className={`vx-plate overflow-hidden rounded-2xl border ${active ? "border-cyan/50 ring-2 ring-cyan/30" : "border-transparent"} ${recovery ? "bg-[#0d1a28]" : "bg-[#f4efe4] text-[#2a241c]"}`}>
              <div className="flex items-start">
                <button type="button" onClick={() => onOpen(item)} aria-current={active ? "true" : undefined} className="min-w-0 flex-1 px-4 py-3 text-left">
                  <span className={`font-mono text-[10px] uppercase tracking-[0.18em] ${recovery ? "text-cyan" : "text-[#8a7b68]"}`}>{recovery ? "Recovery codes" : "Private note"}</span>
                  <span className="mt-1 block truncate text-sm font-medium">{item.title}</span>
                  {recovery ? (
                    <span className={`mt-2 block text-xs ${recovery ? "text-muted" : ""}`}>{count} codes · hidden</span>
                  ) : (
                    <span className="mt-3 block h-7 rounded-sm opacity-70" style={{ background: "repeating-linear-gradient(#f4efe4, #f4efe4 6px, rgb(42 36 28 / 0.16) 7px)" }} aria-hidden="true" />
                  )}
                  <span className={`mt-2 block truncate text-[11px] ${recovery ? "text-muted" : "text-[#8a7b68]"}`}>{item.updated ?? item.subtitle}</span>
                </button>
                <button
                  type="button"
                  aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
                  aria-pressed={item.favorite}
                  onClick={() => onToggleFav(item)}
                  className={`px-3 py-3 ${item.favorite ? "text-warning" : recovery ? "text-muted hover:text-ink" : "text-[#8a7b68] hover:text-[#2a241c]"}`}
                >
                  <Star filled={!!item.favorite} />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function NotePaper({
  item,
  revealed,
  copied,
  onReveal,
  onCopy,
}: {
  item: VaultItem;
  revealed: Record<string, boolean>;
  copied: string | null;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
}) {
  const field = item.fields[0];
  if (!field) return null;
  const key = `${item.id}:${field.id}`;
  const open = !field.secret || revealed[key];
  const words = field.value.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="vx-paper overflow-hidden rounded-2xl text-[#2a241c] shadow-[0_22px_50px_rgb(0_0_0/0.35)]">
      <div className="flex items-center justify-between border-b border-[#e4d8c4] px-5 py-3 pl-12">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8a7b68]">Private note</p>
        <p className="text-[11px] text-[#8a7b68]">{words} words · {item.updated ?? "On file"}</p>
      </div>
      <div className="min-h-40 px-5 py-4 pl-12">
        <p className={`whitespace-pre-wrap text-sm leading-7 ${open ? "" : "text-[#8a7b68]"}`}>{open ? field.value : "• • • • • • • • • •\n• • • • • • • • • •\n• • • • • • • • • •"}</p>
      </div>
      <div className="flex gap-2 border-t border-[#e4d8c4] px-5 py-3 pl-12">
        {field.secret && (
          <button type="button" onClick={() => onReveal(key, field.label)} className="rounded-lg border border-[#d9cbb6] bg-white/50 px-2.5 py-1 text-xs text-[#5c5348] hover:text-[#2a241c]">
            {open ? "Hide note" : "Reveal note"}
          </button>
        )}
        <button type="button" onClick={() => onCopy(key, field.value)} className="rounded-lg border border-[#d9cbb6] bg-white/50 px-2.5 py-1 text-xs text-[#5c5348] hover:text-[#2a241c]">
          {copied === key ? "Copied" : "Copy note"}
        </button>
      </div>
    </div>
  );
}

export function RecoveryBoard({
  item,
  revealed,
  copied,
  onReveal,
  onCopy,
}: {
  item: VaultItem;
  revealed: Record<string, boolean>;
  copied: string | null;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
}) {
  const field = item.fields[0];
  const codes = (field?.value ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
  const [spent, setSpent] = useState<string[]>([]);

  useEffect(() => {
    setSpent(readSpent());
  }, [item.id]);

  function toggle(code: string) {
    const id = `${item.id}:${code}`;
    const next = spent.includes(id) ? spent.filter((entry) => entry !== id) : [...spent, id];
    setSpent(next);
    sessionStorage.setItem(SPENT_KEY, JSON.stringify(next));
  }

  if (!field) return null;
  const left = codes.filter((code) => !spent.includes(`${item.id}:${code}`)).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-[#07111c]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">Recovery set</p>
          <p className="mt-1 text-sm text-soft">{left} of {codes.length} still unused</p>
        </div>
        <p className="font-mono text-2xl text-ink">{String(left).padStart(2, "0")}</p>
      </div>
      <ul className="grid gap-2 p-3 sm:grid-cols-2">
        {codes.map((code, index) => {
          const key = `${item.id}:code:${index}`;
          const open = !!revealed[key];
          const used = spent.includes(`${item.id}:${code}`);
          return (
            <li key={code} className={`vx-plate rounded-xl border px-3 py-3 ${used ? "border-line bg-white/[0.02] opacity-60" : "border-cyan/20 bg-cyan/[0.04]"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-muted">{String(index + 1).padStart(2, "0")}</span>
                {used && <span className="text-[10px] uppercase tracking-wide text-warning">Used</span>}
              </div>
              <p className={`mt-2 font-mono text-sm ${open ? "text-cyan" : "tracking-[0.22em] text-soft"}`}>{open ? code : "••••-••••"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => onReveal(key, `Code ${index + 1}`)} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-soft hover:text-ink">
                  {open ? "Hide" : "Reveal"}
                </button>
                <button type="button" onClick={() => onCopy(key, code)} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-soft hover:text-ink">
                  {copied === key ? "Copied" : "Copy"}
                </button>
                <button type="button" onClick={() => toggle(code)} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-soft hover:text-ink">
                  {used ? "Restore" : "Mark used"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SecretList({
  items,
  selectedId,
  onOpen,
  onToggleFav,
}: {
  items: VaultItem[];
  selectedId: string | null;
  onOpen: (item: VaultItem) => void;
  onToggleFav: (item: VaultItem) => void;
}) {
  if (items.length === 0) return <p className="px-3 py-10 text-center text-sm text-muted">No items match this view.</p>;
  const groups = new Map<string, VaultItem[]>();
  for (const item of items) {
    const project = item.project || "Project";
    groups.set(project, [...(groups.get(project) ?? []), item]);
  }
  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
      {[...groups].map(([project, rows]) => (
        <section key={project}>
          <h3 className="px-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{project}</h3>
          <ul className="mt-2 space-y-1.5" role="list">
            {rows.map((item) => {
              const active = item.id === selectedId;
              return (
                <li key={item.id} className={`vx-plate flex items-stretch overflow-hidden rounded-xl border bg-[#071018] ${active ? "border-cyan/40" : "border-white/10"}`}>
                  <button type="button" onClick={() => onOpen(item)} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                    <span className="font-mono text-sm text-cyan">{item.title}</span>
                    {item.env && <span className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${ENV_TONE[item.env]}`}>{item.env}</span>}
                  </button>
                  <button
                    type="button"
                    aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
                    aria-pressed={item.favorite}
                    onClick={() => onToggleFav(item)}
                    className={`px-2 ${item.favorite ? "text-warning" : "text-muted hover:text-ink"}`}
                  >
                    <Star filled={!!item.favorite} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function SecretConsole({
  item,
  kin,
  revealed,
  copied,
  onReveal,
  onCopy,
  onOpen,
}: {
  item: VaultItem;
  kin: VaultItem[];
  revealed: Record<string, boolean>;
  copied: string | null;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
  onOpen: (item: VaultItem) => void;
}) {
  const field = item.fields[0];
  if (!field) return null;
  const key = `${item.id}:${field.id}`;
  const lineKey = `${key}:line`;
  const open = !field.secret || revealed[key];
  const line = `${item.title}=${field.value}`;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-line bg-[#071018] shadow-[0_18px_40px_rgb(0_0_0/0.35)]">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-danger/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
          <span className="ml-2 truncate font-mono text-[11px] text-muted">
            {item.project ?? "secret"} · {item.env ?? "value"} · .env
          </span>
        </div>
        <div className="flex gap-3 px-4 py-4">
          <span className="select-none font-mono text-xs text-white/25">1</span>
          <p className={`min-w-0 flex-1 font-mono text-sm leading-relaxed ${open ? "break-all text-cyan" : "tracking-[0.18em] text-soft"}`}>
            {open ? line : `${item.title}=${"•".repeat(16)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 px-4 pb-4">
          {field.secret && (
            <button type="button" onClick={() => onReveal(key, field.label)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-soft hover:text-ink">
              {open ? "Hide" : "Reveal"}
            </button>
          )}
          <button type="button" onClick={() => onCopy(key, field.value)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-soft hover:text-ink">
            {copied === key ? "Copied" : "Copy value"}
          </button>
          <button type="button" onClick={() => onCopy(lineKey, line)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-soft hover:text-ink">
            {copied === lineKey ? "Copied" : "Copy as env"}
          </button>
        </div>
      </div>
      {kin.length > 0 && (
        <div>
          <p className="text-xs text-muted">Also in {item.project}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {kin.map((other) => (
              <button key={other.id} type="button" onClick={() => onOpen(other)} className="rounded-full border border-line px-3 py-1 font-mono text-xs text-soft hover:border-cyan/40 hover:text-ink">
                {other.title}
                {other.env ? ` · ${other.env}` : ""}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const ACCESS: Record<string, string[]> = {
  Owner: ["View", "Edit", "Share", "Admin"],
  Administrator: ["View", "Edit", "Share", "Admin"],
  Editor: ["View", "Edit"],
  Viewer: ["View"],
};

export function TeamHall({
  name,
  handoffs,
  items,
  onOpen,
  onRevoke,
}: {
  name: string;
  handoffs: ChamberHandoff[];
  items: VaultItem[];
  onOpen: (item: VaultItem) => void;
  onRevoke: (id: string) => void;
}) {
  const [seats, setSeats] = useState<{ name: string; role: string }[]>([]);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState("Editor");
  const roster = [
    ...MEMBERS.map((member) => ({
      name: member.role === "Owner" ? name : member.name,
      role: member.role,
      detail: `${member.detail} · ${member.place}`,
    })),
    ...seats.map((seat) => ({ name: seat.name, role: seat.role, detail: "Invited just now" })),
  ];

  function addSeat() {
    const next = draft.trim();
    if (next.length < 2) return;
    setSeats((current) => [...current, { name: next, role }]);
    setDraft("");
  }

  return (
    <div className="border-b border-line bg-navy/40 px-4 py-4 sm:px-6">
      <div
        className="flex min-h-28 flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-navy/60 px-4 py-5"
      >
        <div>
          <p className="text-xs text-muted">{ORG.name} · {ORG.address}</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">People with access</h2>
        </div>
        <p className="text-xs text-muted">{roster.length} people · administrators can invite members · shared records stay below</p>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {roster.map((person, index) => (
          <li key={`${person.role}-${person.name}`} className="vx-in" style={{ ["--i" as string]: String(index) }}>
            <div className="vx-plate h-full rounded-2xl border border-line bg-white/[0.03] p-3">
              <div className="flex items-center gap-3">
                <span className="relative shrink-0">
                  <Portrait name={person.name} className="h-10 w-10" />
                  {index === 0 && <span className="vx-live absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-success" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{person.name}</span>
                  <span className="block truncate text-[11px] uppercase tracking-wider text-cyan">{person.role}</span>
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">{person.detail}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {(ACCESS[person.role] ?? ["View"]).map((chip) => (
                  <span key={chip} className="rounded-md border border-line px-1.5 py-0.5 text-[10px] text-soft">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </li>
        ))}
        <li>
          <form
            className="flex h-full flex-col gap-2 rounded-2xl border border-dashed border-line p-3"
            onSubmit={(event) => {
              event.preventDefault();
              addSeat();
            }}
          >
            <p className="text-sm font-medium">Invite someone</p>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Name" className="rounded-lg border border-line bg-midnight/60 px-2.5 py-1.5 text-sm outline-none focus:border-cyan/50" />
            <select value={role} onChange={(event) => setRole(event.target.value)} className="rounded-lg border border-line bg-midnight/60 px-2.5 py-1.5 text-sm outline-none focus:border-cyan/50">
              <option>Administrator</option>
              <option>Editor</option>
              <option>Viewer</option>
            </select>
            <button type="submit" className="mt-auto rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:brightness-110">
              Send invite
            </button>
          </form>
        </li>
      </ul>
      <div className="mt-4">
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Shared records</p>
        {handoffs.length === 0 ? (
          <p className="mt-2 text-sm text-muted">None yet. Open a record and share it with a teammate.</p>
        ) : (
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {handoffs.map((entry) => (
              <li key={entry.id} className="flex w-64 shrink-0 items-center justify-between gap-2 rounded-xl border border-cyan/25 bg-cyan/[0.05] px-3 py-2">
                <button
                  type="button"
                  onClick={() => {
                    const match = items.find((item) => item.id === entry.itemId);
                    if (match) onOpen(match);
                  }}
                  className="min-w-0 text-left"
                >
                  <span className="block truncate text-sm">{entry.title}</span>
                  <span className="block truncate text-xs text-muted">{entry.revoked ? "Revoked · change this password" : `${entry.to} · ${entry.window}`}</span>
                </button>
                {!entry.revoked && (
                  <button type="button" onClick={() => onRevoke(entry.id)} className="shrink-0 text-xs text-cyan">
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function SecurityRoom({
  items,
  witness,
  travel,
  recoveryHint,
  onOpen,
  onTravel,
}: {
  items: VaultItem[];
  witness: ChamberWitness[];
  travel: boolean;
  recoveryHint: string;
  onOpen: (item: VaultItem) => void;
  onTravel: (next: boolean) => void;
}) {
  const weak = items.filter((item) => item.weak);
  const reused = items.filter((item) => item.reused);
  const score = Math.max(40, 100 - weak.length * 8 - reused.length * 10);
  const [drawn, setDrawn] = useState(0);
  const [sessions, setSessions] = useState([
    { id: "here", device: "This browser", place: "Lagos", when: "Now", current: true, ended: false },
    { id: "laptop", device: "MacBook Pro · Safari", place: "Lagos office", when: "2 days ago", current: false, ended: false },
    { id: "phone", device: "iPhone · SecureVault", place: "Lekki", when: "Last week", current: false, ended: false },
  ]);
  const tone = score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444";
  const r = 46;
  const c = 2 * Math.PI * r;
  const live = sessions.filter((row) => !row.ended).length;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(score));
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero rounded-[1.85rem] border border-line px-5 py-7 sm:px-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">Security</p>
          <h1 className="mt-2 text-3xl">What needs attention</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Weak and reused passwords are checked on this device after the vault is unlocked. The findings below come from the records in this vault.
          </p>
        </div>

        <div className="vx-stagger mt-6 grid gap-4 lg:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-5 rounded-3xl border border-line bg-white/[0.03] p-5">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(148 163 184 / 0.16)" strokeWidth="8" />
                <circle cx="60" cy="60" r={r} fill="none" stroke={tone} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (drawn / 100) * c} className="vx-draw" />
              </svg>
              <p className="absolute inset-0 grid place-items-center text-3xl font-semibold">{score}</p>
              <span className="sr-only">Preview score {score} out of 100</span>
            </div>
            <div>
              <p className="text-sm text-muted">Security score</p>
              <p className="mt-1 text-lg font-medium">{score >= 80 ? "Looking steady" : "A few items need a look"}</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">The score drops when a password is weak or reused.</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Meter label="Reused" value={reused.length} hint="Same password on more than one login" />
            <Meter label="Weak" value={weak.length} hint="Short or easy to guess" />
            <Meter label="Sessions" value={live} hint="Still signed in" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/[0.03] px-4 py-3">
          <div>
            <p className="text-sm font-medium">{travel ? "Travel mode is on" : "Travel mode is off"}</p>
            <p className="mt-1 text-xs text-muted">While it is on, cards and secrets are removed from this open vault until you unlock travel mode again.</p>
          </div>
          <button type="button" onClick={() => onTravel(!travel)} className="rounded-lg border border-line px-3 py-1.5 text-sm text-soft hover:text-ink">
            {travel ? "Turn off" : "Turn on"}
          </button>
        </div>

        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          <Finding title="Reused passwords" items={reused} empty="No reused passwords in this vault." onOpen={onOpen} />
          <Finding title="Weak passwords" items={weak} empty="No weak passwords in this vault." onOpen={onOpen} />
        </div>

        <div className="mt-6 grid gap-4">
          <BreachPanel items={items} />
          <RecoveryDrillPanel recoveryHint={recoveryHint} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section>
            <h2 className="text-sm font-medium">Activity</h2>
            <p className="mt-1 text-xs text-muted">Who opened or copied a field. The value itself is never stored.</p>
            {witness.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-line bg-white/[0.03] px-4 py-3 text-sm text-muted">No fields opened yet. Reveal one on a record.</p>
            ) : (
              <ol className="relative mt-3 space-y-3 border-l border-cyan/30 pl-4">
                {witness.map((line) => (
                  <li key={line.id}>
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-cyan" />
                    <button
                      type="button"
                      onClick={() => {
                        const match = items.find((item) => item.id === line.itemId);
                        if (match) onOpen(match);
                      }}
                      className="w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-left hover:border-cyan/30"
                    >
                      <span className="block text-sm">{line.who} {("kind" in line && line.kind === "copy") ? "copied" : "opened"} {line.label}</span>
                      <span className="block text-xs text-muted">{line.title} · value not recorded</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section>
            <h2 className="text-sm font-medium">Devices and sessions</h2>
            <p className="mt-1 text-xs text-muted">End a session you do not recognise.</p>
            <ul className="mt-3 space-y-2">
              {sessions.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/[0.03] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.ended ? "bg-white/20" : row.current ? "vx-live bg-cyan" : "bg-success"}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm">
                        {row.device}
                        {row.current && <span className="ml-2 text-xs text-cyan">This device</span>}
                      </p>
                      <p className="truncate text-xs text-muted">{row.place} · {row.ended ? "Ended" : row.when}</p>
                    </div>
                  </div>
                  {!row.current && !row.ended && (
                    <button
                      type="button"
                      onClick={() => setSessions((current) => current.map((session) => (session.id === row.id ? { ...session, ended: true } : session)))}
                      className="shrink-0 rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink"
                    >
                      End
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <p className="mt-8 text-xs text-muted">Local preview · records stay in this browser</p>
      </div>
    </div>
  );
}

function Meter({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-mono text-3xl">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p>
    </div>
  );
}

function Finding({
  title,
  items,
  empty,
  onOpen,
}: {
  title: string;
  items: VaultItem[];
  empty: string;
  onOpen: (item: VaultItem) => void;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white/[0.03] p-4">
      <h2 className="text-sm font-medium">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item)} className="flex w-full items-center justify-between gap-3 rounded-xl bg-midnight/40 px-3 py-2 text-left hover:bg-midnight/70">
                <span>
                  <span className="block text-sm">{item.title}</span>
                  <span className="text-xs text-warning">Needs attention</span>
                </span>
                <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full w-2/3 rounded-full bg-warning" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
