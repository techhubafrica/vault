"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Portrait } from "@/components/ui/Portrait";
import { clearSession, TEST_LOGIN, type DemoSession, readSession } from "@/lib/demo-session";
import { copyText } from "@/lib/clipboard";
import { pushActivity, readActivity, type ActivityLine } from "@/lib/vault-activity";
import { ensureVault, lockVaultKeys, readEnvelope, unlockWithPassword, vaultUnlocked } from "@/lib/vault-crypto";
import { withHealth } from "@/lib/vault-health";
import { ACCEPT_DOCS, ACCEPT_IMAGES, Dropzone, FileBoard, checkPicked } from "./Attachments";
import { Credential, IDENTITY_STYLES, inferIdentityStyle, type IdentityStyle } from "./Credential";
import {
  BankAccountCard,
  CardStudio,
  InteractiveBankCard,
  InteractivePaymentCard,
  PaymentCard,
} from "./PaymentCard";
import {
  expiryOk,
  formatExpiry,
  formatPan,
  networkById,
  resolveDesign,
  type NetworkId,
} from "./card-designs";
import {
  KIND_LABEL,
  MEMBERS,
  ORG,
  SAMPLE,
  SECTIONS,
  inSection,
  isTravelHeld,
  itemsFor,
  readExtraItems,
  readGoneSample,
  readTrash,
  readTravelSeal,
  sectionFor,
  stripCardSecrets,
  suggestSecret,
  writeExtraItems,
  writeGoneSample,
  writeTrash,
  writeTravelSeal,
  type Env,
  type Kind,
  type SectionId,
  type VaultItem,
} from "./data";
import { NoteList, NotePaper, RecoveryBoard, SecretConsole, SecretList, SecurityRoom, TeamHall } from "./chambers";
import { AccountRoom } from "./AccountRoom";
import { ActivityRoom, ProofRoom, TrashRoom, UnlockGate } from "./rooms";
import { imageUrl, useVaultFiles, type FileMeta } from "./vault-files";

const NAV_GROUPS: { label: string; ids: SectionId[] }[] = [
  { label: "Home", ids: ["overview"] },
  { label: "Records", ids: ["logins", "documents", "identities", "cards", "notes"] },
  { label: "Operations", ids: ["secrets", "team", "security", "proof"] },
  { label: "Organization", ids: ["activity", "trash", "account"] },
];

const AUTO_LOCK_MS = 5 * 60 * 1000;

const ENV_TONE: Record<Env, string> = {
  Development: "text-success border-success/40 bg-success/10",
  Staging: "text-warning border-warning/40 bg-warning/10",
  Production: "text-danger border-danger/40 bg-danger/10",
};

function mask(value: string) {
  return "•".repeat(Math.min(18, Math.max(10, value.length)));
}

type Handoff = {
  id: string;
  itemId: string;
  title: string;
  to: string;
  window: string;
  revoked: boolean;
};

type WitnessLine = {
  id: string;
  itemId: string;
  title: string;
  label: string;
  who: string;
  kind?: "reveal" | "copy";
};

const HAND_TO = MEMBERS.flatMap((member) => (member.name ? [member.name] : []));
const HAND_WINDOWS = ["1 hour", "24 hours", "7 days"] as const;

export function VaultApp() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<DemoSession | null | undefined>(undefined);
  const [unlocked, setUnlocked] = useState(false);
  const [section, setSection] = useState<SectionId>("overview");
  const [env, setEnv] = useState<Env | "All">("All");
  const [query, setQuery] = useState("");
  const [extras, setExtras] = useState<VaultItem[]>([]);
  const [trash, setTrash] = useState<VaultItem[]>([]);
  const [gone, setGone] = useState<string[]>([]);
  const [fav, setFav] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(SAMPLE[0].id);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [notice, setNotice] = useState(true);
  const [travel, setTravel] = useState(false);
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [activity, setActivity] = useState<ActivityLine[]>([]);
  const [handoffItem, setHandoffItem] = useState<VaultItem | null>(null);
  const [revokeNote, setRevokeNote] = useState<string | null>(null);
  const [facet, setFacet] = useState("All");
  const [dbSynced, setDbSynced] = useState(false);
  const [dbItems, setDbItems] = useState<VaultItem[] | null>(null);
  const files = useVaultFiles();

  useEffect(() => {
    let active = true;
    const current = readSession();
    if (!current) {
      router.replace("/sign-in");
      return;
    }
    setSession(current);
    setExtras(readExtraItems().map(stripCardSecrets));
    setTrash(readTrash().map(stripCardSecrets));
    setGone(readGoneSample());
    setTravel(Boolean(readTravelSeal()));
    setActivity(readActivity());
    setUnlocked(vaultUnlocked());

    fetch("/api/vault/state")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            items?: VaultItem[];
            trash?: VaultItem[];
            travel?: boolean;
            activity?: ActivityLine[];
            handoffs?: Handoff[];
          } | null,
        ) => {
          if (!active || !payload) return;
          if (Array.isArray(payload.items)) {
            const clean = payload.items.map(stripCardSecrets);
            setDbItems(clean);
            if (clean.length > 0) setSelectedId((prev) => (prev && clean.some((i) => i.id === prev) ? prev : clean[0].id));
          }
          if (Array.isArray(payload.trash)) setTrash(payload.trash.map(stripCardSecrets));
          if (typeof payload.travel === "boolean") setTravel(payload.travel);
          if (Array.isArray(payload.activity)) setActivity(payload.activity);
          if (Array.isArray(payload.handoffs)) setHandoffs(payload.handoffs);
          setDbSynced(true);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNavOpen(false);
        setAdding(false);
        setHandoffItem(null);
      }
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && !adding && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adding]);

  const allItems = useMemo(() => {
    const base = dbItems !== null ? dbItems : [...extras, ...SAMPLE.filter((item) => !gone.includes(item.id))];
    const live = base
      .map(stripCardSecrets)
      .filter((item) => !trash.some((entry) => entry.id === item.id))
      .filter((item) => !(travel && isTravelHeld(item)))
      .map((item) => ({
        ...item,
        favorite: item.id in fav ? fav[item.id] : !!item.favorite,
      }));
    return withHealth(live);
  }, [dbItems, extras, fav, gone, trash, travel]);

  const witness = useMemo<WitnessLine[]>(
    () =>
      activity
        .filter((line) => (line.kind === "reveal" || line.kind === "copy") && line.itemId)
        .map((line) => ({
          id: line.id,
          itemId: line.itemId ?? "",
          title: line.title,
          label: line.label,
          who: line.who,
          kind: line.kind === "copy" ? "copy" : "reveal",
        })),
    [activity],
  );

  const filtered = useMemo(
    () => itemsFor(allItems, section, env, query).filter((item) => matchFacet(section, facet, item)),
    [allItems, section, env, query, facet],
  );

  useEffect(() => {
    if (section === "security" || section === "overview" || section === "account" || section === "proof" || section === "activity" || section === "trash") return;
    if (!filtered.some((item) => item.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? null);
      setMobileDetail(false);
    }
  }, [filtered, selectedId, section]);

  useEffect(() => {
    if (!unlocked) return;
    let timer = window.setTimeout(sleepLock, AUTO_LOCK_MS);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(sleepLock, AUTO_LOCK_MS);
    };
    window.addEventListener("pointerdown", bump);
    window.addEventListener("keydown", bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
    };
  }, [unlocked]);

  if (!session) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-sm text-muted">
        <p>Opening your vault…</p>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <UnlockGate
        email={session.email}
        onUnlock={async (password) => {
          const opened = readEnvelope()
            ? await unlockWithPassword(password)
            : session.email === TEST_LOGIN.email && password === TEST_LOGIN.password
              ? await ensureVault(password, TEST_LOGIN.recovery)
              : false;
          if (opened) setUnlocked(true);
          return opened;
        }}
      />
    );
  }

  const signer = session.name;
  const selected = allItems.find((item) => item.id === selectedId) ?? null;
  const currentSection = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];
  const canAdd = section !== "team" && section !== "security" && section !== "overview" && section !== "account" && section !== "proof" && section !== "activity" && section !== "trash";

  function choose(id: SectionId) {
    setSection(id);
    setQuery("");
    setFacet("All");
    setNavOpen(false);
    setMobileDetail(false);
    const nextEnv = id === "secrets" ? env : "All";
    if (id !== "secrets") setEnv("All");
    if (id === "overview" || id === "security" || id === "account" || id === "proof" || id === "activity" || id === "trash") return;
    const next = itemsFor(allItems, id, nextEnv, "");
    if (!next.some((item) => item.id === selectedId)) setSelectedId(next[0]?.id ?? null);
  }

  function openItem(item: VaultItem) {
    const dest = inSection(item, section) ? section : sectionFor(item);
    setSection(dest);
    setSelectedId(item.id);
    setMobileDetail(true);
    setQuery("");
    setNavOpen(false);
  }

  function toggleFav(item: VaultItem) {
    const nextFav = !item.favorite;
    setFav((current) => ({ ...current, [item.id]: nextFav }));
    if (dbItems !== null) {
      setDbItems((current) => (current ? current.map((e) => (e.id === item.id ? { ...e, favorite: nextFav } : e)) : current));
    }
    void fetch(`/api/vault/items/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: nextFav }),
    }).catch(() => {});
  }

  function note(kind: ActivityLine["kind"], title: string, label: string, itemId?: string) {
    const id = crypto.randomUUID();
    const at = Date.now();
    setActivity((lines) => pushActivity(lines, { kind, title, label, who: signer, itemId }));
    void fetch("/api/vault/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, itemId, title, label, who: signer, kind, at }),
    }).catch(() => {});
  }

  function revealField(item: VaultItem, label: string, key: string) {
    const opening = !revealed[key];
    setRevealed((current) => ({ ...current, [key]: !current[key] }));
    if (!opening) return;
    note("reveal", item.title, label, item.id);
  }

  function sealHandoff(to: string, window: string) {
    if (!handoffItem) return;
    const id = crypto.randomUUID();
    setHandoffs((current) => [
      { id, itemId: handoffItem.id, title: handoffItem.title, to, window, revoked: false },
      ...current,
    ]);
    void fetch("/api/vault/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handoffCreate: { id, itemId: handoffItem.id, title: handoffItem.title, to, window } }),
    }).catch(() => {});
    note("share", handoffItem.title, `with ${to}`, handoffItem.id);
    setHandoffItem(null);
  }

  function revokeHandoff(id: string) {
    const entry = handoffs.find((row) => row.id === id);
    setHandoffs((current) => current.map((row) => (row.id === id ? { ...row, revoked: true } : row)));
    void fetch("/api/vault/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handoffRevokeId: id }),
    }).catch(() => {});
    if (entry) {
      note("revoke", entry.title, `share with ${entry.to}`, entry.itemId);
      setRevokeNote(`Access for ${entry.to} is revoked. They may already have seen or copied ${entry.title}. Change that password.`);
    }
  }

  const sealed = travel && (section === "cards" || section === "secrets");

  async function copyValue(key: string, value: string) {
    const ok = await copyText(value);
    if (!ok) {
      setCopied(null);
      return;
    }
    setCopied(key);
    const item = allItems.find((entry) => key.startsWith(`${entry.id}:`));
    if (item) note("copy", item.title, key.split(":")[1] ?? "field", item.id);
    window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1600);
  }

  function sleepLock() {
    lockVaultKeys();
    setUnlocked(false);
    setRevealed({});
  }

  function lock() {
    sleepLock();
    clearSession();
    void fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    router.push("/sign-in");
  }

  function setTravelMode(on: boolean) {
    void fetch("/api/vault/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ travel: on }),
    }).catch(() => {});
    if (on) {
      const held = extras.filter(isTravelHeld);
      writeTravelSeal(JSON.stringify(held));
      const kept = extras.filter((item) => !isTravelHeld(item));
      setExtras(kept);
      writeExtraItems(kept);
      setTravel(true);
      note("travel", "Travel mode", "on");
      return;
    }
    const sealedItems = readTravelSeal();
    if (sealedItems) {
      try {
        const held = JSON.parse(sealedItems) as VaultItem[];
        const next = [...held.map(stripCardSecrets), ...extras];
        setExtras(next);
        writeExtraItems(next);
      } catch {
        /* ignore a broken seal */
      }
    }
    writeTravelSeal(null);
    setTravel(false);
    note("travel", "Travel mode", "off");
  }

  function moveToTrash(item: VaultItem) {
    const nextTrash = [{ ...item, deleted: true }, ...trash.filter((entry) => entry.id !== item.id)];
    setTrash(nextTrash);
    writeTrash(nextTrash);
    if (dbItems !== null) {
      setDbItems((current) => (current ? current.filter((entry) => entry.id !== item.id) : current));
    }
    if (extras.some((entry) => entry.id === item.id)) {
      const next = extras.filter((entry) => entry.id !== item.id);
      setExtras(next);
      writeExtraItems(next);
    } else {
      const nextGone = [...gone, item.id];
      setGone(nextGone);
      writeGoneSample(nextGone);
    }
    void fetch(`/api/vault/items/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deleted: true }),
    }).catch(() => {});
    note("trash", item.title, "record", item.id);
  }

  function restoreItem(item: VaultItem) {
    const nextTrash = trash.filter((entry) => entry.id !== item.id);
    setTrash(nextTrash);
    writeTrash(nextTrash);
    if (dbItems !== null) {
      setDbItems((current) => (current ? [{ ...item, deleted: false }, ...current.filter((e) => e.id !== item.id)] : current));
    }
    if (SAMPLE.some((entry) => entry.id === item.id)) {
      const nextGone = gone.filter((id) => id !== item.id);
      setGone(nextGone);
      writeGoneSample(nextGone);
    } else {
      const next = [{ ...item, deleted: false }, ...extras];
      setExtras(next);
      writeExtraItems(next);
    }
    void fetch(`/api/vault/items/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deleted: false }),
    }).catch(() => {});
    note("restore", item.title, "record", item.id);
  }

  function purgeItem(item: VaultItem) {
    const nextTrash = trash.filter((entry) => entry.id !== item.id);
    setTrash(nextTrash);
    writeTrash(nextTrash);
    void fetch(`/api/vault/items/${encodeURIComponent(item.id)}`, { method: "DELETE" }).catch(() => {});
  }

  function addItem(item: VaultItem) {
    const next = [item, ...extras];
    setExtras(next);
    writeExtraItems(next);
    if (dbItems !== null) {
      setDbItems((current) => (current ? [item, ...current] : [item]));
    }
    void fetch("/api/vault/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    }).catch(() => {});
    setSelectedId(item.id);
    setAdding(false);
    setMobileDetail(true);
    if (!inSection(item, section)) setSection(sectionFor(item));
  }

  return (
    <div className="vx-app flex h-dvh overflow-hidden text-ink">
      <aside className="hidden h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-r border-line bg-navy/80 shadow-[12px_0_40px_rgb(0_0_0/0.35)] md:flex">
        <Sidebar session={session} section={section} items={allItems} travel={travel} onChoose={choose} onLock={lock} />
      </aside>

      {navOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setNavOpen(false)} />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-navy">
            <Sidebar session={session} section={section} items={allItems} travel={travel} onChoose={choose} onLock={lock} />
          </aside>
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="vx-room" aria-hidden="true" />
        <header className="relative z-10 border-b border-line bg-midnight/55 backdrop-blur-md">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line md:hidden"
              aria-label="Open menu"
              onClick={() => setNavOpen(true)}
            >
              <MenuIcon />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{currentSection.label}</p>
              <p className="truncate text-xs text-muted">{ORG.name} · {session.email}</p>
            </div>
            {dbSynced && (
              <span className="hidden items-center gap-2 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-success lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-success vx-live-jade" />
                Synced
              </span>
            )}
            <button
              type="button"
              aria-pressed={travel}
              onClick={() => setTravelMode(!travel)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${travel ? "border-cyan/50 bg-cyan/10 text-cyan" : "border-line text-soft hover:text-ink"}`}
            >
              <SealIcon />
              <span className="hidden sm:inline">{travel ? "Travel mode on" : "Travel mode"}</span>
            </button>
            <button
              type="button"
              onClick={lock}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink"
            >
              <LockIcon />
              <span className="hidden lg:inline">Lock</span>
            </button>
          </div>
          {section !== "security" && section !== "overview" && section !== "account" && section !== "proof" && section !== "activity" && section !== "trash" && !sealed && (
            <div className="px-4 pb-3 sm:px-5">
              <label className="relative block">
                <span className="sr-only">Search your vault</span>
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                  <SearchIcon />
                </span>
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder(section)}
                  className="w-full rounded-xl border border-line bg-midnight/50 py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-muted/60 focus:border-cyan/50"
                />
              </label>
            </div>
          )}
        </header>

        {notice && (
          <div className="relative z-10 flex items-start justify-between gap-3 border-b border-line bg-cyan/[0.06] px-4 py-2.5 text-xs leading-relaxed text-soft sm:px-5">
            <p>Local preview for Northwind Studio. Records are encrypted in this browser. Unbuilt clients such as the browser extension and command line are marked Planned.</p>
            <button type="button" onClick={() => setNotice(false)} className="shrink-0 text-muted hover:text-ink" aria-label="Dismiss notice">
              <CloseIcon />
            </button>
          </div>
        )}

        <div key={section} className="vx-enter relative z-10 flex min-h-0 flex-1 flex-col">
        {section === "overview" ? (
          <Overview name={session.name} items={allItems} travel={travel} handoffs={handoffs} witness={witness} onOpen={openItem} onChoose={choose} />
        ) : section === "account" ? (
          <AccountRoom email={session.email} name={session.name} />
        ) : section === "security" ? (
          <SecurityRoom items={allItems} witness={witness} travel={travel} recoveryHint={readEnvelope()?.recoveryHint ?? TEST_LOGIN.recovery.slice(0, 4)} onOpen={openItem} onTravel={setTravelMode} />
        ) : section === "proof" ? (
          <ProofRoom items={allItems} />
        ) : section === "activity" ? (
          <ActivityRoom lines={activity} items={allItems} onOpen={openItem} />
        ) : section === "trash" ? (
          <TrashRoom items={trash} onRestore={restoreItem} onPurge={purgeItem} />
        ) : sealed ? (
          <TravelGate chamber={currentSection.label} onLift={() => setTravelMode(false)} />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {section === "team" && (
              <TeamHall name={session.name} handoffs={handoffs} items={allItems} onOpen={openItem} onRevoke={revokeHandoff} />
            )}
            {section === "secrets" && (
              <div
                className="mx-4 mt-4 rounded-2xl border border-line bg-navy/60 px-5 py-4 sm:mx-5"
              >
                <div>
                  <p className="text-xs text-muted">Developer secrets</p>
                  <p className="mt-1 text-lg font-medium text-ink">API keys and environment values</p>
                  <p className="mt-1 text-sm text-muted">Production values stay masked until you reveal them.</p>
                </div>
              </div>
            )}
            <div className="flex min-h-0 flex-1">
            <section className={`min-h-0 w-full flex-col border-line md:flex md:shrink-0 md:border-r ${section === "cards" ? "md:w-[26rem] lg:w-[32rem]" : section === "notes" || section === "secrets" ? "md:w-[24rem] lg:w-[26rem]" : "md:w-[22rem] lg:w-96"} ${mobileDetail ? "hidden" : "flex"}`}>
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <p className="min-w-0 text-xs text-muted">
                  <span className="text-soft">{filtered.length}</span> {filtered.length === 1 ? "item" : "items"}
                  <span className="hidden sm:inline"> · {currentSection.hint}</span>
                </p>
                {canAdd && (
                  <button type="button" onClick={() => setAdding(true)} className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:brightness-110">
                    {section === "secrets" ? "New secret" : section === "notes" ? "New note" : section === "documents" ? "New document" : section === "logins" ? "New login" : section === "identities" ? "New identity" : section === "cards" ? "New card" : "New item"}
                  </button>
                )}
              </div>
              {section === "secrets" ? (
                <div className="flex gap-2 overflow-x-auto px-4 pb-3 sm:px-5">
                  {(["All", "Development", "Staging", "Production"] as const).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setEnv(name)}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs ${env === name ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line text-muted hover:text-ink"}`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              ) : (
                <FacetRow value={facet} options={facetsFor(section, allItems)} onChange={setFacet} />
              )}
              {section === "notes" ? (
                <NoteList
                  items={filtered}
                  selectedId={selectedId}
                  onOpen={(item) => {
                    setSelectedId(item.id);
                    setMobileDetail(true);
                  }}
                  onToggleFav={toggleFav}
                />
              ) : section === "secrets" ? (
                <SecretList
                  items={filtered}
                  selectedId={selectedId}
                  onOpen={(item) => {
                    setSelectedId(item.id);
                    setMobileDetail(true);
                  }}
                  onToggleFav={toggleFav}
                />
              ) : (
              <ul className={`min-h-0 flex-1 overflow-y-auto px-2 pb-4 ${section === "cards" ? "space-y-4 px-3" : ""}`} role="list">
                {filtered.length === 0 && (
                  <li className="px-3 py-10 text-center text-sm text-muted">No items match this view.</li>
                )}
                {filtered.map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <li key={item.id} className={section === "cards" ? "" : `vx-plate flex items-stretch rounded-xl border border-transparent ${active ? "border-cyan/30 bg-primary/15" : "hover:bg-white/[0.04]"}`}>
                      {section === "cards" ? (
                        <WalletRow
                          item={item}
                          active={active}
                          onOpen={() => {
                            setSelectedId(item.id);
                            setMobileDetail(true);
                          }}
                          onToggleFav={() => toggleFav(item)}
                        />
                      ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setMobileDetail(true);
                        }}
                        aria-current={active ? "true" : undefined}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-3 text-left"
                      >
                        <RecordFace item={item} thumb={imageUrl(files.meta[item.id], files.urls)} count={files.meta[item.id]?.length ?? 0} />
                      </button>
                      )}
                      {section !== "cards" && (
                      <button
                        type="button"
                        aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
                        aria-pressed={item.favorite}
                        onClick={() => toggleFav(item)}
                        className={`px-2 ${item.favorite ? "text-warning" : "text-muted hover:text-ink"}`}
                      >
                        <StarIcon filled={!!item.favorite} />
                      </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              )}
            </section>

            <section className={`min-h-0 min-w-0 flex-1 flex-col overflow-y-auto ${mobileDetail ? "flex" : "hidden md:flex"}`}>
              {selected ? (
                <ItemDetail
                  item={selected}
                  revealed={revealed}
                  copied={copied}
                  handoffs={handoffs.filter((entry) => entry.itemId === selected.id)}
                  witness={witness.filter((line) => line.itemId === selected.id)}
                  attachments={files.meta[selected.id] ?? []}
                  urls={files.urls}
                  onAddFiles={(list) => files.addFiles(selected.id, list)}
                  onRemoveFile={(id) => files.removeFile(selected.id, id)}
                  onBack={() => setMobileDetail(false)}
                  onToggleFav={() => toggleFav(selected)}
                  onReveal={(key, label) => revealField(selected, label, key)}
                  onCopy={copyValue}
                  onHandoff={() => setHandoffItem(selected)}
                  onRevoke={revokeHandoff}
                  onTrash={() => moveToTrash(selected)}
                  kin={allItems.filter((item) => item.kind === "secret" && item.project === selected.project && item.id !== selected.id)}
                  onOpenKin={openItem}
                />
              ) : (
                <div className="grid flex-1 place-items-center px-6 text-sm text-muted">
                  <p>Select an item to see it here.</p>
                </div>
              )}
            </section>
            </div>
          </div>
        )}
        </div>
      </div>

      {adding && <AddItemDialog section={section} onClose={() => setAdding(false)} onAdd={addItem} onAttach={files.addFiles} />}
      {handoffItem && <HandoffDialog item={handoffItem} onClose={() => setHandoffItem(null)} onSeal={sealHandoff} />}
      {revokeNote && (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg rounded-2xl border border-warning/40 bg-navy p-4 shadow-[0_18px_50px_rgb(0_0_0/0.4)] sm:inset-x-auto sm:right-6">
          <p className="text-sm leading-relaxed text-soft">{revokeNote}</p>
          <button type="button" onClick={() => setRevokeNote(null)} className="mt-3 text-xs text-cyan">
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

function searchPlaceholder(section: SectionId) {
  if (section === "logins") return "Search logins and networks";
  if (section === "documents") return "Search documents";
  if (section === "identities") return "Search identities";
  if (section === "cards") return "Search accounts and cards";
  if (section === "notes") return "Search notes and codes";
  if (section === "secrets") return "Search secrets";
  if (section === "team") return "Search shared records";
  return "Search your vault";
}

function fieldOf(item: VaultItem, id: string) {
  return item.fields.find((field) => field.id === id)?.value ?? "";
}

function last4(value: string) {
  const digits = value.replace(/\s/g, "");
  return digits.slice(-4) || "••••";
}

function sectionCount(items: VaultItem[], id: SectionId) {
  if (id === "overview" || id === "account" || id === "proof" || id === "activity") return null;
  if (id === "security") return items.filter((item) => item.weak || item.reused).length;
  if (id === "trash") return null;
  return items.filter((item) => inSection(item, id)).length;
}

function Overview({
  name,
  items,
  travel,
  handoffs,
  witness,
  onOpen,
  onChoose,
}: {
  name: string;
  items: VaultItem[];
  travel: boolean;
  handoffs: Handoff[];
  witness: WitnessLine[];
  onOpen: (item: VaultItem) => void;
  onChoose: (id: SectionId) => void;
}) {
  const attention = items.filter((item) => item.weak || item.reused);
  const recent = [...items].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite)).slice(0, 5);
  const openHandoffs = handoffs.filter((entry) => !entry.revoked);
  const score = Math.max(40, 100 - items.filter((item) => item.weak).length * 8 - items.filter((item) => item.reused).length * 10);
  const rooms = SECTIONS.filter((entry) => ["logins", "documents", "identities", "cards", "notes", "secrets", "team", "security"].includes(entry.id));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero overflow-hidden rounded-[1.85rem] border border-line px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            <Portrait name={name} className="h-20 w-20 shrink-0 ring-2 ring-cyan/30" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">{ORG.name} · {ORG.city}</p>
              <h1 className="mt-2 text-3xl sm:text-4xl">Welcome back, {name}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
                The vault is open on this device. Records are encrypted here before anything would be stored. Check what the server would see, run a recovery drill, or take cards and secrets off this device while you travel.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => onChoose("proof")} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium">
                  What we see
                </button>
                <button type="button" onClick={() => onChoose("security")} className="rounded-xl border border-line px-4 py-2 text-sm text-soft hover:text-ink">
                  Security
                </button>
                <button type="button" onClick={() => onChoose("account")} className="rounded-xl border border-line px-4 py-2 text-sm text-soft hover:text-ink">
                  Subscription
                </button>
                <div className="flex -space-x-2">
                  {MEMBERS.map((member) => (
                    <Portrait key={member.email} name={member.name} className="h-8 w-8 ring-2 ring-navy" />
                  ))}
                </div>
              </div>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-3 lg:w-[22rem] lg:grid-cols-1">
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Health</p>
                <p className="mt-1 font-mono text-3xl">{score}</p>
              </div>
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Records</p>
                <p className="mt-1 font-mono text-3xl">{items.length}</p>
              </div>
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Activity</p>
                <p className="mt-1 font-mono text-3xl">{witness.length}</p>
              </div>
            </div>
          </div>
          <p className="mt-5 text-xs text-soft">
            {openHandoffs.length} shared · {attention.length} need a look
            {travel ? " · travel mode on" : " · vault open"}
          </p>
        </div>

        <div className="vx-stage mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {rooms.map((entry) => {
            const held = travel && (entry.id === "cards" || entry.id === "secrets");
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onChoose(entry.id)}
                className="vx-plate vx-kpi rounded-[1.35rem] border border-line p-4 text-left"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan">
                  <TabGlyph id={entry.id} />
                </span>
                <p className="mt-4 font-mono text-2xl font-semibold tracking-tight">{held ? "—" : sectionCount(items, entry.id)}</p>
                <p className="mt-1 text-sm text-soft">{entry.label}</p>
                <p className="mt-1 text-[11px] text-muted">{held ? "Removed while traveling" : entry.hint}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["proof", "What our server sees", "A real ciphertext beside the open record"],
            ["activity", "Activity", "Reveals and copies, without the values"],
            ["trash", "Trash", "Restore a record before it is gone"],
          ].map(([id, title, hint]) => (
            <button key={id} type="button" onClick={() => onChoose(id as SectionId)} className="vx-plate rounded-2xl border border-line bg-navy/50 px-4 py-4 text-left">
              <p className="text-sm font-medium">{title}</p>
              <p className="mt-1 text-xs text-muted">{hint}</p>
            </button>
          ))}
        </div>

        <WalletPreview items={items} travel={travel} onOpen={onOpen} onChoose={onChoose} />

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <section className="rounded-[1.5rem] border border-line bg-navy/50 p-4 shadow-[0_16px_40px_rgb(0_0_0/0.25)] sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">Recent records</h2>
              <button type="button" onClick={() => onChoose("logins")} className="text-xs text-cyan">
                Open logins
              </button>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {recent.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => onOpen(item)} className="flex w-full items-center gap-3 py-3 text-left">
                    <KindMark kind={item.kind} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.title}</span>
                      <span className="block truncate text-xs text-muted">
                        {KIND_LABEL[item.kind]} · {item.updated ?? item.subtitle}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[1.5rem] border border-warning/30 bg-warning/[0.06] p-4 shadow-[0_16px_40px_rgb(0_0_0/0.2)] sm:p-5">
            <h2 className="text-sm font-medium">Needs a look</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">Reused and weak passwords, checked on this device.</p>
            <ul className="mt-3 space-y-2">
              {attention.length === 0 && <li className="text-sm text-muted">Nothing needs a look.</li>}
              {attention.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => onOpen(item)} className="w-full rounded-xl bg-midnight/40 px-3 py-2 text-left">
                    <span className="block text-sm">{item.title}</span>
                    <span className="text-xs text-warning">{item.reused ? "Reused password" : "Weak password"}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => onChoose("security")} className="mt-4 text-xs text-cyan">
              Open security
            </button>
          </section>
        </div>
        <p className="mt-6 text-xs text-muted">Browser extension and command line · Planned</p>
      </div>
    </div>
  );
}

function Sidebar({
  session,
  section,
  items,
  travel,
  onChoose,
  onLock,
}: {
  session: DemoSession;
  section: SectionId;
  items: VaultItem[];
  travel: boolean;
  onChoose: (id: SectionId) => void;
  onLock: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between px-4 py-4">
        <Link href="/" aria-label="SecureVault home">
          <Logo />
        </Link>
      </div>
      <div className="px-4 pb-3">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-gradient-to-br from-cyan/10 to-transparent px-3 py-3">
          <Portrait name={session.name} className="h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{ORG.name}</p>
            <p className="truncate text-[11px] text-muted">{travel ? "Travel mode on" : "Vault open on this device"}</p>
          </div>
        </div>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" aria-label="Vault">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted">{group.label}</p>
            <ul className="space-y-1.5">
              {group.ids.map((id, index) => {
                const entry = SECTIONS.find((sectionEntry) => sectionEntry.id === id);
                if (!entry) return null;
                const active = section === entry.id;
                const count = sectionCount(items, entry.id);
                const held = travel && (entry.id === "cards" || entry.id === "secrets");
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => onChoose(entry.id)}
                      style={{ ["--i" as string]: String(index) }}
                      className={`vx-nav-item flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm ${active ? "vx-nav-on text-ink" : "text-soft hover:bg-white/[0.04] hover:text-ink"}`}
                    >
                      <span className={`vx-nav-mark grid h-8 w-8 shrink-0 place-items-center rounded-lg ${active ? "text-cyan" : "text-muted"}`} aria-hidden="true">
                        <TabGlyph id={entry.id} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-left">{entry.label}</span>
                      {held ? (
                        <span className="font-mono text-[10px] uppercase tracking-wide text-cyan">Hidden</span>
                      ) : count !== null ? (
                        <span className={`min-w-5 rounded-full px-1.5 text-center font-mono text-[11px] ${active ? "bg-cyan/20 text-cyan" : "text-muted"}`}>{count}</span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Portrait name={session.name} className="h-9 w-9 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{session.name}</span>
            <span className="block truncate text-xs text-muted">{session.email}</span>
          </span>
        </div>
        <Link href="/admin" className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-soft hover:bg-white/[0.04] hover:text-ink">
          <ConsoleIcon />
          System admin
        </Link>
        <button type="button" onClick={onLock} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-soft hover:bg-white/[0.04] hover:text-ink">
          <LockIcon />
          Lock vault
        </button>
      </div>
    </>
  );
}

function ItemDetail({
  item,
  revealed,
  copied,
  handoffs,
  witness,
  attachments,
  urls,
  onAddFiles,
  onRemoveFile,
  onBack,
  onToggleFav,
  onReveal,
  onCopy,
  onHandoff,
  onRevoke,
  onTrash,
  kin,
  onOpenKin,
}: {
  item: VaultItem;
  revealed: Record<string, boolean>;
  copied: string | null;
  handoffs: Handoff[];
  witness: WitnessLine[];
  attachments: FileMeta[];
  urls: Record<string, string>;
  onAddFiles: (files: File[]) => Promise<string[]>;
  onRemoveFile: (id: string) => void;
  onBack: () => void;
  onToggleFav: () => void;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
  onHandoff: () => void;
  onRevoke: (id: string) => void;
  onTrash: () => void;
  kin: VaultItem[];
  onOpenKin: (item: VaultItem) => void;
}) {
  const wide = item.kind === "card" || item.kind === "document" || item.kind === "identity" || item.kind === "note" || item.kind === "recovery";
  const photo = imageUrl(attachments, urls);
  const canAttach = item.kind === "document" || item.kind === "identity" || item.kind === "note" || item.kind === "card";
  const imagesOnly = item.kind === "card" && !!resolveDesign(item.design, fieldOf(item, "network"));
  return (
    <div className={`mx-auto w-full px-4 py-5 sm:px-8 sm:py-8 ${wide ? "max-w-3xl" : "max-w-2xl"}`}>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-cyan md:hidden">
        Back to items
      </button>
      <RecordHero item={item} revealed={revealed} copied={copied} photoUrl={photo} kin={kin} onReveal={onReveal} onCopy={onCopy} onOpen={onOpenKin} />
      {canAttach && (
        <FileBoard
          files={attachments}
          urls={urls}
          variant={item.kind === "document" || item.kind === "note" ? "gallery" : "strip"}
          label={attachLabel(item)}
          hint={imagesOnly ? "A photo of the physical card · PNG, JPG, WEBP, or GIF · up to 4 MB" : "PNG, JPG, WEBP, GIF, or PDF · up to 4 MB · stays in this browser"}
          accept={imagesOnly ? ACCEPT_IMAGES : ACCEPT_DOCS}
          imagesOnly={imagesOnly}
          onAdd={onAddFiles}
          onRemove={onRemoveFile}
        />
      )}
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan">{KIND_LABEL[item.kind]}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{item.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {item.subtitle}
            {item.updated ? ` · ${item.updated}` : ""}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={item.favorite}
          onClick={onToggleFav}
          className={`rounded-lg border border-line p-2 ${item.favorite ? "text-warning" : "text-muted hover:text-ink"}`}
          aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
        >
          <StarIcon filled={!!item.favorite} />
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {item.env && <span className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${ENV_TONE[item.env]}`}>{item.env}</span>}
        {item.weak && <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 text-[11px] text-warning">Weak password</span>}
        {item.reused && <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 text-[11px] text-warning">Reused password</span>}
        {item.created && <span className="rounded-md border border-line px-2 py-0.5 text-[11px] text-muted">Added just now</span>}
        <button type="button" onClick={onHandoff} className="rounded-md border border-cyan/40 bg-cyan/10 px-2 py-0.5 text-[11px] text-cyan">
          Share with a teammate
        </button>
        <button type="button" onClick={onTrash} className="rounded-md border border-line px-2 py-0.5 text-[11px] text-muted hover:text-ink">
          Move to trash
        </button>
      </div>
      {handoffs.length > 0 && (
        <ul className="mt-4 space-y-2">
          {handoffs.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-navy/60 px-4 py-3">
              <span className="min-w-0">
                <span className="block text-sm">{entry.revoked ? "Share revoked" : `Shared with ${entry.to}`}</span>
                <span className="text-xs text-muted">{entry.revoked ? "Revoked. Change this password if it was seen." : `${entry.window} · the value stays masked`}</span>
              </span>
              {!entry.revoked && (
                <button type="button" onClick={() => onRevoke(entry.id)} className="shrink-0 rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink">
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {item.kind !== "note" && item.kind !== "recovery" && item.kind !== "secret" && (
      <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-navy/45">
        {item.fields.map((field) => {
          const key = `${item.id}:${field.id}`;
          const open = !field.secret || revealed[key];
          return (
            <div key={field.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:items-center">
              <dt className="text-xs text-muted">{field.label}</dt>
              <dd className={`min-w-0 break-all text-sm ${field.mono ? "font-mono" : ""} ${field.secret && !open ? "tracking-[0.2em] text-soft" : "whitespace-pre-wrap"}`}>
                {open ? field.value : mask(field.value)}
              </dd>
              <div className="flex gap-2">
                {field.secret && (
                  <button type="button" onClick={() => onReveal(key, field.label)} aria-pressed={open} className="rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink">
                    {open ? "Hide" : "Reveal"}
                  </button>
                )}
                <button type="button" onClick={() => onCopy(key, field.value)} className="rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink">
                  {copied === key ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          );
        })}
      </dl>
      )}
      {witness.length > 0 && (
        <section className="mt-6 rounded-2xl border border-line bg-white/[0.03] p-4">
          <h2 className="text-sm font-medium">Activity</h2>
          <p className="mt-1 text-xs text-muted">Who opened or copied a field. The value itself is never written here.</p>
          <ul className="mt-3 space-y-2">
            {witness.map((line) => (
              <li key={line.id} className="text-sm">
                {line.who} {line.kind === "copy" ? "copied" : "opened"} {line.label}
                <span className="mt-0.5 block text-xs text-muted">Value not recorded</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-xs text-muted">Local preview · records stay in this browser</p>
    </div>
  );
}


function attachLabel(item: VaultItem) {
  if (item.kind === "document") return "Add a scan or file";
  if (item.kind === "identity") return "Add a photo or scan";
  if (item.kind === "note") return "Attach an image or PDF";
  if (resolveDesign(item.design, fieldOf(item, "network"))) return "Add a photo of this card";
  return "Add a bank letter";
}

function identityBucket(item: VaultItem) {
  const style = inferIdentityStyle(item.title, item.design);
  if (style === "tax") return "Tax";
  if (style === "company") return "Company";
  return "Personal";
}

function blobText(item: VaultItem) {
  return [item.title, item.subtitle, ...item.fields.filter((field) => !field.secret).map((field) => `${field.label} ${field.value}`)].join(" ").toLowerCase();
}

function matchFacet(section: SectionId, facet: string, item: VaultItem) {
  if (!facet || facet === "All") return true;
  if (section === "logins") {
    if (facet === "Wi-Fi") return item.kind === "wifi";
    if (facet === "Logins") return item.kind === "login";
    if (facet === "Attention") return !!(item.weak || item.reused);
  }
  if (section === "documents") {
    const hay = blobText(item);
    if (facet === "Contracts") return /agreement|contract|msa|client/.test(hay);
    if (facet === "Certificates") return /certificate|insurance|cover|policy/.test(hay);
    if (facet === "Filings") return /filing|incorporation|registration/.test(hay);
    if (facet === "Governance") return /board|governance|resolution/.test(hay);
  }
  if (section === "identities") return identityBucket(item) === facet;
  if (section === "notes") {
    if (facet === "Notes") return item.kind === "note";
    if (facet === "Recovery") return item.kind === "recovery";
  }
  if (section === "cards") {
    const design = resolveDesign(item.design, fieldOf(item, "network"));
    if (facet === "Accounts") return !design;
    return !!design && networkById(design.network).name === facet;
  }
  return true;
}

function facetsFor(section: SectionId, items: VaultItem[]) {
  if (section === "logins") return ["All", "Logins", "Wi-Fi", "Attention"];
  if (section === "documents") return ["All", "Contracts", "Certificates", "Filings", "Governance"];
  if (section === "identities") return ["All", "Personal", "Company", "Tax"];
  if (section === "notes") return ["All", "Notes", "Recovery"];
  if (section === "cards") {
    const names = new Set<string>();
    let accounts = false;
    for (const item of items) {
      if (!inSection(item, "cards")) continue;
      const design = resolveDesign(item.design, fieldOf(item, "network"));
      if (!design) accounts = true;
      else names.add(networkById(design.network).name);
    }
    const ordered = ["Visa", "Mastercard", "American Express", "Discover", "UnionPay", "JCB", "Diners Club", "Maestro", "Verve", "RuPay", "Elo"].filter((name) => names.has(name));
    return ["All", ...ordered, ...(accounts ? ["Accounts"] : [])];
  }
  return [];
}

function FacetRow({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  if (options.length < 2) return null;
  return (
    <div className="flex gap-2 overflow-x-auto px-4 pb-3 sm:px-5">
      {options.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name)}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs ${value === name ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line text-muted hover:text-ink"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function WalletRow({
  item,
  active,
  onOpen,
  onToggleFav,
}: {
  item: VaultItem;
  active: boolean;
  onOpen: () => void;
  onToggleFav: () => void;
}) {
  const design = resolveDesign(item.design, fieldOf(item, "network"));
  return (
    <div className={`rounded-2xl p-1 ${active ? "ring-2 ring-cyan" : ""}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{item.title}</p>
          <p className="truncate text-xs text-muted">{faceLine(item)}</p>
        </div>
        <button
          type="button"
          aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
          aria-pressed={item.favorite}
          onClick={onToggleFav}
          className={`shrink-0 ${item.favorite ? "text-warning" : "text-muted hover:text-ink"}`}
        >
          <StarIcon filled={!!item.favorite} />
        </button>
      </div>
      <button type="button" onClick={onOpen} aria-current={active ? "true" : undefined} aria-label={item.title} className="block w-full text-left">
        {design ? (
          <PaymentCard
            design={design}
            pan={fieldOf(item, "number")}
            holder={fieldOf(item, "holder") || fieldOf(item, "name") || item.title}
            expiry={fieldOf(item, "expiry")}
            masked
            decorative
          />
        ) : (
          <BankAccountCard bank={fieldOf(item, "bank") || item.title} name={fieldOf(item, "name") || item.title} number={fieldOf(item, "number")} decorative />
        )}
      </button>
    </div>
  );
}

function WalletPreview({
  items,
  travel,
  onOpen,
  onChoose,
}: {
  items: VaultItem[];
  travel: boolean;
  onOpen: (item: VaultItem) => void;
  onChoose: (id: SectionId) => void;
}) {
  const cards = items.filter((item) => item.kind === "card" && item.vault !== "shared");
  if (!cards.length) return null;
  return (
    <section className="mt-8">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Wallet</h2>
        <button type="button" onClick={() => onChoose("cards")} className="text-xs text-cyan">
          Open cards
        </button>
      </div>
      {travel ? (
        <p className="mt-3 rounded-2xl border border-cyan/30 bg-cyan/5 px-4 py-3 text-sm text-soft">Cards are hidden while travel mode is on.</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {cards.slice(0, 4).map((item) => {
            const design = resolveDesign(item.design, fieldOf(item, "network"));
            return (
              <button key={item.id} type="button" onClick={() => onOpen(item)} className="rounded-2xl text-left">
                <p className="mb-1.5 truncate px-1 text-xs text-muted">{item.title}</p>
                {design ? (
                  <PaymentCard
                    design={design}
                    pan={fieldOf(item, "number")}
                    holder={fieldOf(item, "holder") || fieldOf(item, "name") || item.title}
                    expiry={fieldOf(item, "expiry")}
                    masked
                    decorative
                  />
                ) : (
                  <BankAccountCard bank={fieldOf(item, "bank") || item.title} name={fieldOf(item, "name") || item.title} number={fieldOf(item, "number")} decorative />
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

type PendingFile = { file: File; url: string };

const FOLDERS = ["Company filings", "Client contracts", "Cover", "Governance"];

function AddItemDialog({
  section,
  onClose,
  onAdd,
  onAttach,
}: {
  section: SectionId;
  onClose: () => void;
  onAdd: (item: VaultItem) => void;
  onAttach: (itemId: string, files: File[]) => Promise<string[]>;
}) {
  const titleId = useId();
  const kinds = kindsFor(section);
  const [kind, setKind] = useState<Kind>(kinds[0] ?? "login");
  const [instrument, setInstrument] = useState<"card" | "account">("card");
  const [networkId, setNetworkId] = useState<NetworkId>("visa");
  const [designId, setDesignId] = useState("visa-classic");
  const [idStyle, setIdStyle] = useState<IdentityStyle>("national");
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [website, setWebsite] = useState("");
  const [secret, setSecret] = useState("");
  const [pan, setPan] = useState("");
  const [billing, setBilling] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [project, setProject] = useState("northwind");
  const [env, setEnv] = useState<Env>("Development");
  const [folder, setFolder] = useState("Company filings");
  const [status, setStatus] = useState("Filed");
  const [authority, setAuthority] = useState("");
  const [expires, setExpires] = useState("");
  const [network, setNetwork] = useState("WPA3");
  const [bank, setBank] = useState("");
  const [routing, setRouting] = useState("");
  const [pending, setPending] = useState<PendingFile[]>([]);
  const pendingRef = useRef<PendingFile[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(() => {
    return () => {
      for (const entry of pendingRef.current) URL.revokeObjectURL(entry.url);
    };
  }, []);

  const cardNetwork = networkById(networkId);
  const design = cardNetwork.designs.find((entry) => entry.id === designId) ?? cardNetwork.designs[0];
  const plastic = kind === "card" && instrument === "card";
  const imagesOnly = plastic;
  const canAttach = kind === "document" || kind === "identity" || kind === "note" || kind === "card";
  const photo = pending.find((entry) => entry.file.type.startsWith("image/"))?.url;
  const secretLabel =
    kind === "note"
      ? "Note"
      : kind === "recovery"
        ? "Codes"
        : kind === "secret"
          ? "Value"
          : kind === "document"
            ? "Reference"
            : kind === "identity"
              ? "Number"
              : kind === "card"
                ? "Account number"
                : "Password";

  function clearPending() {
    for (const entry of pendingRef.current) URL.revokeObjectURL(entry.url);
    pendingRef.current = [];
    setPending([]);
  }

  function pickFiles(list: File[]) {
    const { accepted, error: problem } = checkPicked(list, imagesOnly, pending.length);
    if (problem) setError(problem);
    if (!accepted.length) return;
    const next = [...pending, ...accepted.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 6);
    pendingRef.current = next;
    setPending(next);
    if (kind === "document" && !username.trim()) setUsername(next[0].file.name);
  }

  function dropPending(url: string) {
    const hit = pending.find((entry) => entry.url === url);
    if (hit) URL.revokeObjectURL(hit.url);
    const next = pending.filter((entry) => entry.url !== url);
    pendingRef.current = next;
    setPending(next);
  }

  function fillSampleCard() {
    setPan(formatPan(cardNetwork.sample, cardNetwork.groups, cardNetwork.pan));
    setExpires("08 / 28");
    if (!username.trim()) setUsername("Sam Fine");
    if (!title.trim()) setTitle(`${cardNetwork.name} ${design.name}`);
    setShowSecret(true);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!title.trim()) {
      setError(kind === "secret" ? "Name the secret." : plastic ? "Name this card." : "Name this item.");
      return;
    }
    if (plastic) {
      if (pan.replace(/\D/g, "").length !== cardNetwork.pan) {
        setError(`Enter the ${cardNetwork.pan}-digit ${cardNetwork.name} number.`);
        return;
      }
      if (!username.trim()) {
        setError("Add the name on the card.");
        return;
      }
      if (!expiryOk(expires)) {
        setError("Enter an expiry as MM / YY.");
        return;
      }
    } else if (kind === "card") {
      if (!bank.trim()) {
        setError("Name the bank.");
        return;
      }
      if (!secret.trim()) {
        setError("Add the account number.");
        return;
      }
    } else if (kind === "document") {
      if (!secret.trim() && pending.length === 0) {
        setError("Add a file or a reference.");
        return;
      }
    } else if (!secret.trim()) {
      setError(`Add a ${secretLabel.toLowerCase()}.`);
      return;
    }
    if ((kind === "login" || kind === "wifi") && !username.trim()) {
      setError(kind === "wifi" ? "Add the network name." : "Add a username.");
      return;
    }
    if (kind === "secret" && !project.trim()) {
      setError("Name the project.");
      return;
    }

    const id = `preview-${crypto.randomUUID()}`;
    setSaving(true);
    try {
      if (pending.length) {
        const problems = await onAttach(id, pending.map((entry) => entry.file));
        if (problems[0]) {
          setError(problems[0]);
          setSaving(false);
          return;
        }
      }
    } catch {
      setError("The file could not be saved in this browser.");
      setSaving(false);
      return;
    }

    const base = { id, created: true as const, title: title.trim(), favorite: false };
    const lead = pending[0]?.file;
    const fileKind = !lead ? "File" : lead.type.startsWith("image/") ? "Image" : lead.type === "application/pdf" ? "PDF" : "File";
    let item: VaultItem;
    if (plastic) {
      item = {
        ...base,
        vault: "personal",
        kind: "card",
        design: design.id,
        subtitle: `${cardNetwork.name} ${design.name} · ${pan.replace(/\D/g, "").slice(-4)}`,
        updated: `Expires ${expires.trim()}`,
        fields: [
          { id: "network", label: "Network", value: cardNetwork.name },
          { id: "design", label: "Design", value: `${cardNetwork.name} ${design.name}` },
          { id: "holder", label: "Holder", value: username.trim() },
          { id: "expiry", label: "Expires", value: expires.trim() },
          { id: "number", label: "Card number", value: formatPan(pan, cardNetwork.groups, cardNetwork.pan), secret: true, mono: true },
          ...(billing.trim() ? [{ id: "billing", label: "Billing address", value: billing.trim() }] : []),
        ],
      };
    } else if (kind === "card") {
      item = {
        ...base,
        vault: "personal",
        kind,
        subtitle: `${bank.trim()} · ${secret.replace(/\s/g, "").slice(-4)}`,
        updated: "Added just now",
        fields: [
          { id: "bank", label: "Bank", value: bank.trim() },
          { id: "name", label: "Account name", value: username.trim() || title.trim() },
          ...(routing.trim() ? [{ id: "routing", label: "Routing", value: routing.trim(), mono: true }] : []),
          { id: "number", label: "Account number", value: secret.trim(), secret: true, mono: true },
        ],
      };
    } else if (kind === "secret") {
      item = {
        ...base,
        vault: "developer",
        kind,
        subtitle: `${project.trim()} · ${env}`,
        project: project.trim(),
        env,
        fields: [{ id: "value", label: "Value", value: secret, secret: true, mono: true }],
      };
    } else if (kind === "document") {
      item = {
        ...base,
        vault: "personal",
        kind,
        subtitle: `${fileKind} · ${folder.trim() || "Files"}`,
        updated: "Added just now",
        fields: [
          { id: "file", label: "File", value: username.trim() || lead?.name || "Untitled" },
          ...(folder.trim() ? [{ id: "where", label: "Kept", value: folder.trim() }] : []),
          { id: "status", label: "Status", value: status },
          ...(secret.trim() ? [{ id: "ref", label: "Reference", value: secret.trim(), secret: true, mono: true }] : []),
        ],
      };
    } else if (kind === "identity") {
      const styleName = IDENTITY_STYLES.find((entry) => entry.id === idStyle)?.name ?? "Identity";
      item = {
        ...base,
        vault: "personal",
        kind,
        design: idStyle,
        subtitle: styleName,
        updated: expires.trim() ? `Expires ${expires.trim()}` : "Added just now",
        fields: [
          ...(username.trim() ? [{ id: "name", label: "Name", value: username.trim() }] : []),
          ...(authority.trim() ? [{ id: "authority", label: "Authority", value: authority.trim() }] : []),
          ...(expires.trim() ? [{ id: "expires", label: "Expires", value: expires.trim() }] : []),
          { id: "number", label: "Number", value: secret, secret: true, mono: true },
        ],
      };
    } else if (kind === "note") {
      item = { ...base, vault: "personal", kind, subtitle: "Secure note", fields: [{ id: "body", label: "Note", value: secret, secret: true }] };
    } else if (kind === "wifi") {
      item = {
        ...base,
        vault: "personal",
        kind,
        subtitle: username.trim(),
        fields: [
          { id: "network", label: "Network", value: username.trim() },
          { id: "security", label: "Security", value: network },
          { id: "password", label: "Password", value: secret, secret: true },
        ],
      };
    } else if (kind === "recovery") {
      item = {
        ...base,
        vault: "personal",
        kind,
        subtitle: "Backup codes",
        fields: [{ id: "codes", label: "Codes", value: secret, secret: true, mono: true }],
      };
    } else {
      item = {
        ...base,
        vault: "personal",
        kind: "login",
        subtitle: username.trim(),
        fields: [
          { id: "user", label: "Username", value: username.trim() },
          { id: "password", label: "Password", value: secret, secret: true },
          ...(website.trim() ? [{ id: "site", label: "Website", value: website.trim() }] : []),
        ],
      };
    }
    onAdd(item);
  }

  const width = plastic ? "sm:max-w-4xl" : kind === "identity" || kind === "document" || kind === "note" ? "sm:max-w-2xl" : "sm:max-w-xl";
  const drop = plastic
    ? ["Photo of the card", "Optional. The design above is what you will see in the wallet."]
    : kind === "document"
      ? ["Add the file", "Drop a scan, photo, or PDF."]
      : kind === "identity"
        ? ["Add a photo or scan", "A portrait or a page of the document."]
        : kind === "note"
          ? ["Attach a file", "An image or PDF kept with the note."]
          : ["Bank letter", "Optional image or PDF, such as a voided cheque."];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6">
      <button type="button" className="absolute inset-0" aria-label="Close dialog" onClick={onClose} />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(event) => void submit(event)}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-navy p-5 shadow-2xl sm:rounded-3xl sm:p-6 ${width}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">{ORG.name}</p>
            <h2 id={titleId} className="mt-1 text-lg font-semibold">
              New {plastic ? "card" : kind === "card" ? "account" : KIND_LABEL[kind].toLowerCase()}
            </h2>
            <p className="mt-1 text-xs text-muted">Saved in this browser. Nothing is sent to a server.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:text-ink">
            <CloseIcon />
          </button>
        </div>
        <div className="mt-5 space-y-4">
          {kinds.length > 1 && (
            <Choice
              label="Type"
              value={kind}
              onChange={(value) => {
                setKind(value as Kind);
                setError("");
                clearPending();
                if (value === "wifi") setNetwork("WPA3");
              }}
              options={kinds.map((option) => ({ value: option, label: KIND_LABEL[option] }))}
            />
          )}
          {kind === "card" && (
            <Choice
              label="Record"
              value={instrument}
              onChange={(value) => {
                setInstrument(value as "card" | "account");
                setError("");
              }}
              options={[
                { value: "card", label: "Payment card" },
                { value: "account", label: "Bank account" },
              ]}
            />
          )}
          {plastic && (
            <CardStudio
              networkId={networkId}
              designId={design.id}
              pan={pan}
              holder={username}
              expiry={expires}
              masked={!showSecret && pan.length > 0}
              onNetwork={(id) => {
                setNetworkId(id);
                setDesignId(networkById(id).designs[0].id);
                setPan("");
              }}
              onDesign={setDesignId}
            />
          )}
          {kind === "identity" && (
            <div className="space-y-3">
              <Credential
                style={idStyle}
                name={username || "Name on record"}
                number={secret}
                authority={authority}
                expires={expires}
                open={showSecret || !secret}
                photoUrl={photo}
              />
              <Choice label="Document" value={idStyle} onChange={(value) => setIdStyle(value as IdentityStyle)} options={IDENTITY_STYLES.map((style) => ({ value: style.id, label: style.name }))} />
            </div>
          )}
          <Field
            label={kind === "secret" ? "Name" : kind === "login" ? "Service" : plastic ? "Nickname" : "Title"}
            value={title}
            onChange={setTitle}
            placeholder={plastic ? "Travel card" : kind === "login" ? "Google Workspace" : kind === "secret" ? "DATABASE_URL" : ""}
            mono={kind === "secret"}
          />
          {kind === "login" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Website" value={website} onChange={setWebsite} placeholder="workspace.google.com" optional />
              <Field label="Username" value={username} onChange={setUsername} placeholder="name@company.com" />
            </div>
          )}
          {kind === "wifi" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Network" value={username} onChange={setUsername} placeholder="Northwind-Studio" />
              <Choice label="Security" value={network} onChange={setNetwork} options={["WPA3", "WPA2", "WPA2/WPA3"].map((option) => ({ value: option, label: option }))} />
            </div>
          )}
          {kind === "document" && (
            <div className="space-y-4">
              <Field label="File name" value={username} onChange={setUsername} placeholder="certificate.pdf" />
              <Choice label="Folder" value={folder} onChange={setFolder} options={FOLDERS.map((option) => ({ value: option, label: option }))} />
            </div>
          )}
          {kind === "document" && <Choice label="Status" value={status} onChange={setStatus} options={["Draft", "Signed", "Filed"].map((option) => ({ value: option, label: option }))} />}
          {kind === "identity" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name on record" value={username} onChange={setUsername} placeholder="Northwind Studio Ltd" />
              <Field label="Issuing authority" value={authority} onChange={setAuthority} placeholder="Corporate Affairs" />
            </div>
          )}
          {kind === "identity" && <Field label="Expires" value={expires} onChange={setExpires} placeholder="14 Aug 2031" optional />}
          {plastic && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name on card" value={username} onChange={setUsername} placeholder="Sam Fine" />
                <Field label="Expires" value={expires} onChange={(value) => setExpires(formatExpiry(value))} placeholder="08 / 28" inputMode="numeric" mono />
              </div>
              <Field
                label="Card number"
                value={pan}
                onChange={(value) => setPan(formatPan(value, cardNetwork.groups, cardNetwork.pan))}
                placeholder={cardNetwork.groups === "amex" ? "•••• •••••• •••••" : "•••• •••• •••• ••••"}
                secret={!showSecret}
                mono
                inputMode="numeric"
              />
              <p className="text-xs leading-relaxed text-muted">Security codes and PINs are not stored. Keep those on the card itself.</p>
              <Field label="Billing address" value={billing} onChange={setBilling} placeholder="12 Harbor Street" optional />
            </>
          )}
          {kind === "card" && !plastic && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Bank" value={bank} onChange={setBank} placeholder="Harbor Trust" />
                <Field label="Account name" value={username} onChange={setUsername} placeholder="Northwind Studio Ltd" />
              </div>
              <Field label="Routing or sort code" value={routing} onChange={setRouting} placeholder="00-00-00" optional mono />
            </>
          )}
          {kind === "secret" && (
            <>
              <Field label="Project" value={project} onChange={setProject} placeholder="northwind" mono />
              <Choice label="Environment" value={env} onChange={(value) => setEnv(value as Env)} options={["Development", "Staging", "Production"].map((option) => ({ value: option, label: option }))} />
            </>
          )}
          {plastic ? (
            <div className="flex gap-4">
              <button type="button" onClick={() => setShowSecret((open) => !open)} className="text-xs text-soft hover:text-ink">
                {showSecret ? "Hide numbers" : "Show numbers"}
              </button>
              <button type="button" onClick={fillSampleCard} className="text-xs text-cyan">
                Fill a test card
              </button>
            </div>
          ) : kind === "note" || kind === "recovery" ? (
            <Field label={secretLabel} value={secret} onChange={setSecret} placeholder={kind === "recovery" ? "One code on each line" : "Write the note"} multiline />
          ) : (
            <div>
              <Field
                label={secretLabel}
                value={secret}
                onChange={setSecret}
                placeholder={kind === "identity" || kind === "card" ? "Number" : "Value"}
                secret={!showSecret && kind !== "document"}
                mono
                optional={kind === "document"}
              />
              {kind !== "document" && (
                <div className="mt-2 flex gap-4">
                  <button type="button" onClick={() => setShowSecret((open) => !open)} className="text-xs text-soft hover:text-ink">
                    {showSecret ? "Hide" : "Show"}
                  </button>
                  <button type="button" onClick={() => setSecret(suggestSecret())} className="text-xs text-cyan">
                    Generate a password
                  </button>
                </div>
              )}
            </div>
          )}
          {canAttach && (
            <div className="space-y-2">
              <Dropzone accept={imagesOnly ? ACCEPT_IMAGES : ACCEPT_DOCS} label={drop[0]} hint={drop[1]} onPick={pickFiles} />
              {pending.length > 0 && (
                <ul className="space-y-2">
                  {pending.map((entry) => (
                    <li key={entry.url} className="flex items-center gap-2 rounded-xl border border-line px-2 py-2">
                      {entry.file.type.startsWith("image/") ? (
                        <img src={entry.url} alt="" className="h-10 w-10 rounded-md object-cover" />
                      ) : (
                        <span className="grid h-10 w-10 place-items-center rounded-md bg-white/10 text-[10px] font-semibold">{entry.file.type === "application/pdf" ? "PDF" : "FILE"}</span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-sm">{entry.file.name}</span>
                      <button type="button" onClick={() => dropPending(entry.url)} className="text-xs text-muted hover:text-ink">
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {error && <p className="text-xs text-danger">{error}</p>}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl border border-line px-4 py-2.5 text-sm hover:bg-white/5">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 disabled:opacity-60">
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}


const fieldClass = "mt-2 w-full rounded-xl border border-line bg-midnight/70 px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-muted/50 focus:border-cyan/60 focus:ring-2 focus:ring-cyan/15";

function Field({
  label,
  value,
  onChange,
  optional,
  placeholder,
  secret,
  mono,
  multiline,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  placeholder?: string;
  secret?: boolean;
  mono?: boolean;
  multiline?: boolean;
  inputMode?: "numeric" | "text";
}) {
  return (
    <label className="block text-sm text-soft">
      {label}
      {optional && <span className="text-muted"> · optional</span>}
      {multiline ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={5} placeholder={placeholder} className={`${fieldClass} resize-y leading-relaxed ${mono ? "font-mono" : ""}`} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} type={secret ? "password" : "text"} inputMode={inputMode} placeholder={placeholder} autoComplete="off" className={`${fieldClass} ${mono ? "font-mono" : ""}`} />
      )}
    </label>
  );
}

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <fieldset>
      <legend className="text-sm text-soft">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.value)}
              className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-cyan/50 bg-cyan/15 text-ink" : "border-line text-muted hover:text-ink"}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function TravelGate({ chamber, onLift }: { chamber: string; onLift: () => void }) {
  return (
    <div className="grid min-h-0 flex-1 place-items-center px-6 py-10">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{chamber} are off this device</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Travel mode removes cards and secrets from the open vault. Saved cards and secrets stay sealed until you turn travel mode off. Logins, documents, and the rest of the vault stay available.
        </p>
        <button type="button" onClick={onLift} className="mt-6 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:brightness-110">
          Restore cards and secrets
        </button>
      </div>
    </div>
  );
}


function HandoffDialog({ item, onClose, onSeal }: { item: VaultItem; onClose: () => void; onSeal: (to: string, window: string) => void }) {
  const titleId = useId();
  const [to, setTo] = useState(HAND_TO[0] ?? "");
  const [window, setWindow] = useState<(typeof HAND_WINDOWS)[number]>("24 hours");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!to) return;
    onSeal(to, window);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6">
      <button type="button" className="absolute inset-0" aria-label="Close dialog" onClick={onClose} />
      <form role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={submit} className="vx-plate relative w-full rounded-t-3xl border border-line bg-navy p-5 sm:max-w-md sm:rounded-3xl sm:p-6">
        <h2 id={titleId} className="text-lg font-semibold">Share with a teammate</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {item.title} stays in the vault. {to || "A teammate"} can open it for {window}. Revoking later cannot erase what they have already seen or copied, so change the password after a revoke. Nothing is sent from this preview.
        </p>
        <label className="mt-5 block text-sm text-soft">
          Teammate
          <select value={to} onChange={(e) => setTo(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-midnight/60 px-3.5 py-3 text-sm text-ink outline-none focus:border-cyan/50">
            {HAND_TO.map((person) => (
              <option key={person} value={person}>{person}</option>
            ))}
          </select>
        </label>
        <label className="mt-4 block text-sm text-soft">
          Open for
          <select value={window} onChange={(e) => setWindow(e.target.value as (typeof HAND_WINDOWS)[number])} className="mt-2 w-full rounded-xl border border-line bg-midnight/60 px-3.5 py-3 text-sm text-ink outline-none focus:border-cyan/50">
            {HAND_WINDOWS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">Cancel</button>
          <button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:brightness-110">Share</button>
        </div>
      </form>
    </div>
  );
}

function SealIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="8" cy="8" r="5.2" />
      <circle cx="8" cy="8" r="1.6" />
      <path d="M8 2.8v1.6M8 11.6v1.6M2.8 8h1.6M11.6 8h1.6" strokeLinecap="round" />
    </svg>
  );
}

function faceLine(item: VaultItem) {
  if (item.kind === "login") {
    const who = fieldOf(item, "user");
    const site = fieldOf(item, "site");
    return [who, site].filter(Boolean).join(" · ") || item.subtitle;
  }
  if (item.kind === "wifi") return [fieldOf(item, "network") || item.subtitle, fieldOf(item, "security")].filter(Boolean).join(" · ");
  if (item.kind === "document") return [fieldOf(item, "file") || "PDF", item.updated].filter(Boolean).join(" · ");
  if (item.kind === "identity") return [item.subtitle, fieldOf(item, "number") ? `•••• ${last4(fieldOf(item, "number"))}` : ""].filter(Boolean).join(" · ");
  if (item.kind === "card") {
    const brand = fieldOf(item, "network") || fieldOf(item, "bank") || "Account";
    return `${brand} · •••• ${last4(fieldOf(item, "number"))}`;
  }
  if (item.kind === "note" || item.kind === "recovery") return [item.subtitle, item.updated].filter(Boolean).join(" · ");
  if (item.kind === "secret") return [item.project, item.updated].filter(Boolean).join(" · ");
  return item.subtitle;
}

function RecordFace({ item, thumb, count = 0 }: { item: VaultItem; thumb?: string; count?: number }) {
  return (
    <>
      <RecordGlyph item={item} thumb={thumb} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{item.title}</span>
          {count > 0 && <span className="shrink-0 text-[10px] uppercase tracking-wide text-cyan">{count} file{count === 1 ? "" : "s"}</span>}
          {item.weak && <span className="shrink-0 text-[10px] uppercase tracking-wide text-warning">Weak</span>}
          {item.reused && <span className="shrink-0 text-[10px] uppercase tracking-wide text-warning">Reused</span>}
          {item.env && <span className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${ENV_TONE[item.env]}`}>{item.env}</span>}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted">{faceLine(item)}</span>
      </span>
    </>
  );
}

function RecordGlyph({ item, thumb }: { item: VaultItem; thumb?: string }) {
  if (thumb && (item.kind === "document" || item.kind === "identity")) {
    return <img src={thumb} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />;
  }
  if (item.kind === "card") {
    const design = resolveDesign(item.design, fieldOf(item, "network"));
    return (
      <span
        className="relative grid h-9 w-14 shrink-0 place-items-end overflow-hidden rounded-md p-1 text-[9px] font-medium tracking-wider"
        style={design ? { background: design.bg, color: design.color } : { background: "linear-gradient(135deg, #16324e, #0c1c2e)", color: "#fff" }}
        aria-hidden="true"
      >
        <span className="absolute left-1 top-1 h-2 w-2.5 rounded-[2px] bg-warning/80" />
        •••• {last4(fieldOf(item, "number"))}
      </span>
    );
  }
  if (item.kind === "document") {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-[#f4efe6] text-[10px] font-semibold tracking-wide text-[#3d3428]" aria-hidden="true">
        PDF
      </span>
    );
  }
  if (item.kind === "identity") {
    const letter = (fieldOf(item, "name") || item.title).slice(0, 1).toUpperCase();
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-cyan/30 bg-cyan/10 text-sm font-semibold text-cyan" aria-hidden="true">
        {letter}
      </span>
    );
  }
  if (item.kind === "login") {
    const letter = item.title.replace(/^[^A-Za-z0-9]+/, "").slice(0, 1).toUpperCase() || "•";
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-sm font-semibold text-ink" aria-hidden="true">
        {letter}
      </span>
    );
  }
  return <KindMark kind={item.kind} />;
}

function RecordHero({
  item,
  revealed,
  copied,
  photoUrl,
  kin,
  onReveal,
  onCopy,
  onOpen,
}: {
  item: VaultItem;
  revealed: Record<string, boolean>;
  copied: string | null;
  photoUrl?: string;
  kin: VaultItem[];
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
  onOpen: (item: VaultItem) => void;
}) {
  if (item.kind === "card") {
    const design = resolveDesign(item.design, fieldOf(item, "network"));
    const number = item.fields.find((field) => field.id === "number") ?? item.fields.find((field) => field.secret);
    if (!number) return null;
    const panKey = `${item.id}:${number.id}`;
    if (!design) {
      return (
        <InteractiveBankCard
          bank={fieldOf(item, "bank") || item.title}
          name={fieldOf(item, "name") || item.title}
          number={number.value}
          open={!number.secret || !!revealed[panKey]}
          secret={number.secret}
          copied={copied}
          numberKey={panKey}
          onReveal={onReveal}
          onCopy={onCopy}
        />
      );
    }
    return (
      <InteractivePaymentCard
        design={design}
        pan={number.value}
        holder={fieldOf(item, "holder") || fieldOf(item, "name") || item.title}
        expiry={fieldOf(item, "expiry")}
        panOpen={!number.secret || !!revealed[panKey]}
        copied={copied}
        panKey={panKey}
        resetKey={item.id}
        onReveal={onReveal}
        onCopy={onCopy}
      />
    );
  }
  if (item.kind === "identity") return <IdentityCard item={item} revealed={revealed} copied={copied} photoUrl={photoUrl} onReveal={onReveal} onCopy={onCopy} />;
  if (item.kind === "document") return <DocumentSheet item={item} />;
  if (item.kind === "note") return <NotePaper item={item} revealed={revealed} copied={copied} onReveal={onReveal} onCopy={onCopy} />;
  if (item.kind === "recovery") return <RecoveryBoard item={item} revealed={revealed} copied={copied} onReveal={onReveal} onCopy={onCopy} />;
  if (item.kind === "secret") return <SecretConsole item={item} kin={kin} revealed={revealed} copied={copied} onReveal={onReveal} onCopy={onCopy} onOpen={onOpen} />;
  if (item.kind === "login" || item.kind === "wifi") return <LoginStrength item={item} />;
  return null;
}

function LoginStrength({ item }: { item: VaultItem }) {
  const tone = item.weak ? "Weak" : item.reused ? "Reused" : "Unique";
  const width = item.weak ? "w-1/4" : item.reused ? "w-1/2" : "w-full";
  const color = item.weak || item.reused ? "bg-warning" : "bg-success";
  return (
    <div className="rounded-2xl border border-line bg-navy/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.16em] text-muted">{item.kind === "wifi" ? "Network" : "Password"}</p>
        <p className={`text-xs ${item.weak || item.reused ? "text-warning" : "text-success"}`}>{tone}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${width} ${color}`} />
      </div>
      <p className="mt-3 text-sm text-soft">{fieldOf(item, "site") || fieldOf(item, "network") || item.subtitle}</p>
    </div>
  );
}

function DocumentSheet({ item }: { item: VaultItem }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#d9d0c1] bg-[#f7f3ea] text-[#2c261f] shadow-[0_18px_40px_rgb(0_0_0/0.25)]">
      <div className="flex items-center justify-between border-b border-[#e4dccf] px-5 py-3 text-[11px] uppercase tracking-[0.16em] text-[#7a6d5d]">
        <span>Northwind Studio · company file</span>
        <span>{item.updated ?? "On file"}</span>
      </div>
      <div className="px-5 py-6">
        <p className="font-mono text-[11px] text-[#8a7b68]">{fieldOf(item, "file") || item.fields.find((field) => field.label === "File")?.value || item.subtitle}</p>
        <h2 className="mt-2 font-serif text-2xl tracking-tight">{item.title}</h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5c5348]">{fieldOf(item, "where") || fieldOf(item, "party") || fieldOf(item, "matter") || fieldOf(item, "use") || item.subtitle}</p>
      </div>
    </div>
  );
}

function IdentityCard({
  item,
  revealed,
  copied,
  photoUrl,
  onReveal,
  onCopy,
}: {
  item: VaultItem;
  revealed: Record<string, boolean>;
  copied: string | null;
  photoUrl?: string;
  onReveal: (key: string, label: string) => void;
  onCopy: (key: string, value: string) => void;
}) {
  const number = item.fields.find((field) => field.secret) ?? item.fields[0];
  if (!number) return null;
  const key = `${item.id}:${number.id}`;
  const open = !number.secret || revealed[key];
  return (
    <div>
      <Credential
        style={inferIdentityStyle(item.title, item.design)}
        name={fieldOf(item, "name") || item.title}
        number={number.value}
        authority={fieldOf(item, "authority") || fieldOf(item, "office") || item.subtitle}
        expires={fieldOf(item, "expires")}
        open={open}
        photoUrl={photoUrl}
      />
      <div className="mt-3 flex gap-2">
        {number.secret && (
          <button type="button" onClick={() => onReveal(key, number.label)} className="rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink">
            {open ? "Hide number" : "Reveal number"}
          </button>
        )}
        <button type="button" onClick={() => onCopy(key, number.value)} className="rounded-lg border border-line px-2.5 py-1 text-xs text-soft hover:text-ink">
          {copied === key ? "Copied" : "Copy number"}
        </button>
      </div>
    </div>
  );
}


function KindMark({ kind }: { kind: Kind }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-midnight/60 text-cyan" aria-hidden="true">
      <KindGlyph kind={kind} />
    </span>
  );
}

function KindGlyph({ kind }: { kind: Kind }) {
  if (kind === "document") return <DocIcon />;
  if (kind === "identity") return <IdIcon />;
  if (kind === "card") return <CardIcon />;
  if (kind === "note") return <NoteIcon />;
  if (kind === "wifi") return <WifiIcon />;
  if (kind === "recovery") return <ShieldIcon />;
  if (kind === "secret") return <KeyIcon />;
  return <LoginIcon />;
}

function TabGlyph({ id }: { id: SectionId }) {
  const kind: Kind =
    id === "documents" ? "document" : id === "identities" ? "identity" : id === "cards" ? "card" : id === "notes" ? "note" : id === "secrets" ? "secret" : id === "security" ? "recovery" : "login";
  if (id === "overview") return <GridIcon />;
  if (id === "team") return <PeopleIcon />;
  if (id === "account") return <AccountIcon />;
  if (id === "proof" || id === "activity" || id === "trash") return <KindGlyph kind={id === "trash" ? "document" : "recovery"} />;
  return <KindGlyph kind={kind} />;
}

function AccountIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="2" y="3.5" width="12" height="9" rx="1.4" />
      <path d="M2 7h12" />
    </svg>
  );
}

function kindsFor(section: SectionId): Kind[] {
  if (section === "logins") return ["login", "wifi"];
  if (section === "documents") return ["document"];
  if (section === "identities") return ["identity"];
  if (section === "cards") return ["card"];
  if (section === "notes") return ["note", "recovery"];
  if (section === "secrets") return ["secret"];
  return ["login", "document", "identity", "card", "note"];
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M2 5h14M2 9h14M2 13h14" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.5 10.5 3 3" strokeLinecap="round" />
    </svg>
  );
}
function ConsoleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
      <path d="M4 6.5h3M4 9.5h5" strokeLinecap="round" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" strokeLinecap="round" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="m4 4 8 8M12 4 4 12" />
    </svg>
  );
}
function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="m8 1.8 1.7 3.6 3.9.5-2.9 2.7.7 3.9L8 10.6 4.6 12.5l.7-3.9L2.4 5.9l3.9-.5L8 1.8Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function LoginIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="8" cy="6" r="2.2" />
      <path d="M3.5 13.2c.8-2 2.4-3 4.5-3s3.7 1 4.5 3" strokeLinecap="round" />
    </svg>
  );
}
function NoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 2.5h6l3 3V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5a1 1 0 0 1 1-1Z" />
      <path d="M10 2.8V6h3" strokeLinecap="round" />
    </svg>
  );
}
function WifiIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M2.5 6.5a8 8 0 0 1 11 0M4.5 8.7a5 5 0 0 1 7 0" />
      <path d="M8 12.2h.01" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M8 1.8 3 3.6v4.2c0 3.2 2.1 5.4 5 6.4 2.9-1 5-3.2 5-6.4V3.6L8 1.8Z" strokeLinejoin="round" />
    </svg>
  );
}
function KeyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="6" cy="8" r="2.6" />
      <path d="M8.4 8H14M12 8v2" />
    </svg>
  );
}
function DocIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 2.2h5.2L12.8 5.8V13a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8V3a.8.8 0 0 1 .8-.8Z" />
      <path d="M9 2.4V6h3.4M5.2 8.5h5.6M5.2 11h3.6" strokeLinecap="round" />
    </svg>
  );
}
function IdIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.4" />
      <circle cx="5.6" cy="7.4" r="1.3" />
      <path d="M3.8 11.2c.4-1.2 1.2-1.8 1.8-1.8s1.4.6 1.8 1.8M9 6.6h3.2M9 9h2.4" strokeLinecap="round" />
    </svg>
  );
}
function CardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="1.6" y="3.4" width="12.8" height="9.2" rx="1.5" />
      <path d="M1.6 6.4h12.8M3.6 9.6h3" strokeLinecap="round" />
    </svg>
  );
}
function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2.2" y="2.2" width="4.6" height="4.6" rx="1" />
      <rect x="9.2" y="2.2" width="4.6" height="4.6" rx="1" />
      <rect x="2.2" y="9.2" width="4.6" height="4.6" rx="1" />
      <rect x="9.2" y="9.2" width="4.6" height="4.6" rx="1" />
    </svg>
  );
}
function PeopleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="6" cy="6" r="1.8" />
      <path d="M2.8 12.4c.5-1.6 1.7-2.4 3.2-2.4s2.7.8 3.2 2.4" strokeLinecap="round" />
      <circle cx="11" cy="6.2" r="1.4" />
      <path d="M10.6 10.2c.8-.3 1.6-.2 2.4.5.6.6.9 1.3.9 1.9" strokeLinecap="round" />
    </svg>
  );
}
