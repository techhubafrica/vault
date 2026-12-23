"use client";

import { useEffect, useMemo, useState } from "react";
import { activityVerb, formatWhen, type ActivityLine } from "@/lib/vault-activity";
import { breachCount, secretOf, withHealth } from "@/lib/vault-health";
import { currentVaultKey, encryptRecord, fingerprint, type SealedBlob } from "@/lib/vault-crypto";
import { KIND_LABEL, type VaultItem } from "./data";

export function UnlockGate({
  email,
  onUnlock,
}: {
  email: string;
  onUnlock: (password: string) => Promise<boolean>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <form
        className="vx-hero w-full max-w-md rounded-[1.75rem] border border-line p-6 sm:p-8"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          const ok = await onUnlock(password);
          if (!ok) {
            setError("That master password could not unlock this vault.");
            setBusy(false);
          }
        }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">Vault locked</p>
        <h1 className="mt-3 text-3xl">Unlock to continue</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Keys left memory when the vault locked. Enter the master password for {email}.
        </p>
        <label className="mt-6 block text-sm text-soft">
          Master password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="mt-2 h-12 w-full rounded-xl border border-line bg-midnight/70 px-3.5 text-sm outline-none focus:border-cyan/50"
          />
        </label>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy || !password} className="mt-5 h-12 w-full rounded-xl bg-primary text-sm font-medium disabled:opacity-60">
          {busy ? "Unlocking…" : "Unlock vault"}
        </button>
      </form>
    </div>
  );
}

export function ProofRoom({ items }: { items: VaultItem[] }) {
  const live = items.filter((item) => !item.deleted);
  const [selectedId, setSelectedId] = useState(live[0]?.id ?? "");
  const selected = live.find((item) => item.id === selectedId) ?? live[0] ?? null;
  const [blob, setBlob] = useState<SealedBlob | null>(null);
  const [print, setPrint] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    async function run() {
      if (!selected) return;
      if (!currentVaultKey()) {
        setError("Unlock the vault to encrypt a record.");
        return;
      }
      try {
        const sealed = await encryptRecord(
          { title: selected.title, subtitle: selected.subtitle, fields: selected.fields },
          selected.id,
        );
        const mark = await fingerprint(sealed.ct);
        if (!cancel) {
          setBlob(sealed);
          setPrint(mark);
          setError("");
        }
      } catch {
        if (!cancel) setError("This record could not be encrypted.");
      }
    }
    void run();
    return () => {
      cancel = true;
    };
  }, [selected]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero rounded-[1.75rem] border border-line px-5 py-6 sm:px-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">Proof</p>
          <h1 className="mt-2 text-3xl sm:text-4xl">What our server sees</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            The left side is the record after this device unlocks it. The right side is the AES-256-GCM ciphertext that would be stored. Titles, addresses, and secret fields are inside that ciphertext.
          </p>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {live.slice(0, 12).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${selected?.id === item.id ? "border-cyan/50 bg-cyan/10 text-cyan" : "border-line text-muted hover:text-ink"}`}
            >
              {item.title}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-sm text-danger">{error}</p>}

        {selected && blob && (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <section className="rounded-[1.5rem] border border-line bg-navy/55 p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">On this device</p>
              <h2 className="mt-2 text-xl">{selected.title}</h2>
              <p className="mt-1 text-sm text-muted">{KIND_LABEL[selected.kind]} · {selected.subtitle}</p>
              <dl className="mt-4 divide-y divide-line">
                {selected.fields.map((field) => (
                  <div key={field.id} className="py-3">
                    <dt className="text-xs text-muted">{field.label}</dt>
                    <dd className={`mt-1 break-all text-sm ${field.mono ? "font-mono" : ""}`}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rounded-[1.5rem] border border-cyan/25 bg-[#0b1210] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-jade">Stored ciphertext</p>
              <h2 className="mt-2 text-xl">Unreadable without the vault key</h2>
              <p className="mt-1 text-sm text-muted">Nonce, ciphertext, and authenticated record id.</p>
              <dl className="mt-4 space-y-3 font-mono text-[11px] leading-relaxed text-soft">
                <div>
                  <dt className="text-muted">Record</dt>
                  <dd className="mt-1 break-all">{selected.id}</dd>
                </div>
                <div>
                  <dt className="text-muted">AAD</dt>
                  <dd className="mt-1 break-all">{blob.aad}</dd>
                </div>
                <div>
                  <dt className="text-muted">Nonce</dt>
                  <dd className="mt-1 break-all text-jade">{blob.iv}</dd>
                </div>
                <div>
                  <dt className="text-muted">Ciphertext</dt>
                  <dd className="mt-1 max-h-48 overflow-y-auto break-all text-cyan">{blob.ct}</dd>
                </div>
                <div>
                  <dt className="text-muted">Fingerprint</dt>
                  <dd className="mt-1 text-ink">{print}</dd>
                </div>
              </dl>
            </section>
          </div>
        )}
        <p className="mt-6 text-xs text-muted">
          The server can still see email addresses, membership, sizes, and times. A compromised web app could still steal a master password typed into it.
        </p>
      </div>
    </div>
  );
}

export function ActivityRoom({
  lines,
  onOpen,
  items,
}: {
  lines: ActivityLine[];
  items: VaultItem[];
  onOpen: (item: VaultItem) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero rounded-[1.75rem] border border-line px-5 py-6 sm:px-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">Activity</p>
          <h1 className="mt-2 text-3xl">What happened in this vault</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Reveals and copies are both logged. The opened or copied value is never written here.
          </p>
        </div>
        {lines.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-line bg-white/[0.03] px-4 py-6 text-sm text-muted">No activity yet. Reveal or copy a field to start the log.</p>
        ) : (
          <ol className="relative mt-6 space-y-3 border-l border-cyan/30 pl-5">
            {lines.map((line) => (
              <li key={line.id}>
                <span className="absolute -left-[5px] mt-2 h-2.5 w-2.5 rounded-full bg-cyan" />
                <button
                  type="button"
                  onClick={() => {
                    const match = items.find((item) => item.id === line.itemId);
                    if (match) onOpen(match);
                  }}
                  className="w-full rounded-2xl border border-line bg-navy/50 px-4 py-3 text-left hover:border-cyan/30"
                >
                  <span className="block text-sm">
                    {line.who} {activityVerb(line.kind)} {line.label}
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {line.title} · {formatWhen(line.at)} · value not recorded
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

export function TrashRoom({
  items,
  onRestore,
  onPurge,
}: {
  items: VaultItem[];
  onRestore: (item: VaultItem) => void;
  onPurge: (item: VaultItem) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero rounded-[1.75rem] border border-line px-5 py-6 sm:px-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">Trash</p>
          <h1 className="mt-2 text-3xl">Records waiting here</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">Restore a record, or remove it from this preview for good.</p>
        </div>
        {items.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-line bg-white/[0.03] px-4 py-6 text-sm text-muted">Trash is empty.</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-navy/50 px-4 py-3">
                <span>
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="text-xs text-muted">{KIND_LABEL[item.kind]} · {item.subtitle}</span>
                </span>
                <span className="flex gap-2">
                  <button type="button" onClick={() => onRestore(item)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                    Restore
                  </button>
                  <button type="button" onClick={() => onPurge(item)} className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs text-danger">
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function BreachPanel({ items }: { items: VaultItem[] }) {
  const candidates = useMemo(() => withHealth(items).filter((item) => secretOf(item) && (item.kind === "login" || item.kind === "wifi" || item.kind === "secret")), [items]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<{ id: string; title: string; count: number }[] | null>(null);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const next = [];
      for (const item of candidates) {
        const count = await breachCount(secretOf(item));
        next.push({ id: item.id, title: item.title, count });
      }
      setRows(next);
    } catch {
      setError("The breach list could not be reached from this browser.");
    }
    setBusy(false);
  }

  const hits = rows?.filter((row) => row.count > 0) ?? [];

  return (
    <section className="rounded-[1.5rem] border border-line bg-navy/50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">Private breach check</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            Each password is hashed on this device. Only the first 5 characters of the SHA-1 hash are sent.
          </p>
        </div>
        <button type="button" onClick={() => void run()} disabled={busy} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium disabled:opacity-60">
          {busy ? "Checking…" : "Check passwords"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {rows && (
        <p className="mt-3 text-sm text-soft">
          {hits.length === 0 ? "None of the checked passwords appeared in the public breach list." : `${hits.length} password${hits.length === 1 ? "" : "s"} appeared in known breaches.`}
        </p>
      )}
      {hits.length > 0 && (
        <ul className="mt-3 space-y-2">
          {hits.map((row) => (
            <li key={row.id} className="rounded-xl bg-midnight/40 px-3 py-2 text-sm">
              {row.title}
              <span className="ml-2 text-xs text-warning">Seen {row.count.toLocaleString()} times</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RecoveryDrillPanel({ recoveryHint }: { recoveryHint: string }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");

  return (
    <section className="rounded-[1.5rem] border border-line bg-navy/50 p-5">
      <h2 className="text-sm font-medium">Recovery drill</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Test the recovery key without changing the vault. Preview keys start with {recoveryHint}.
      </p>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          setResult(null);
          const { unlockWithRecovery } = await import("@/lib/vault-crypto");
          const ok = await unlockWithRecovery(value);
          if (!ok) setError("That recovery key could not unlock this vault.");
          else setResult("The recovery key works. The vault was not changed.");
        }}
      >
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-midnight/60 px-3 font-mono text-sm outline-none focus:border-cyan/50"
        />
        <button type="submit" className="rounded-xl border border-line px-4 py-2 text-sm text-soft hover:text-ink">
          Run drill
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {result && <p className="mt-2 text-sm text-success">{result}</p>}
    </section>
  );
}
