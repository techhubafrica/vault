"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TEST_LOGIN, nameFromEmail, writeSession } from "@/lib/demo-session";
import { ensureVault, readEnvelope, unlockWithRecovery } from "@/lib/vault-crypto";
import { EMAIL, PasswordField, TextField, primaryButton } from "./fields";

export function RecoveryForm() {
  const router = useRouter();
  const [email, setEmail] = useState<string>(TEST_LOGIN.email);
  const [recovery, setRecovery] = useState("");
  const [mode, setMode] = useState<"drill" | "unlock">("drill");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL.test(trimmed)) {
      setError("Enter the email on your account.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, recovery, mode }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        session?: { name: string; email: string } | null;
      };
      if (!res.ok || !payload.ok) {
        setError(payload.error ?? "That recovery key could not unlock this vault.");
        setBusy(false);
        return;
      }
      if (!readEnvelope() && trimmed === TEST_LOGIN.email) {
        await ensureVault(TEST_LOGIN.password, TEST_LOGIN.recovery);
      } else {
        await unlockWithRecovery(recovery).catch(() => false);
      }
      if (mode === "drill") {
        setResult("The recovery key verified against your vault record. Nothing was changed.");
        setBusy(false);
        return;
      }
      writeSession(
        { name: payload.session?.name ?? nameFromEmail(trimmed), email: payload.session?.email ?? trimmed },
        true,
      );
      router.push("/vault");
    } catch {
      setError("Unable to verify the recovery key right now.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["drill", "Recovery drill"],
            ["unlock", "Unlock vault"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={`rounded-xl border px-3 py-2 text-sm ${mode === id ? "border-cyan/50 bg-cyan/10 text-ink" : "border-line text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-muted">
        {mode === "drill"
          ? "The drill tests the recovery key and leaves the master password and records as they are."
          : "Unlocking with the recovery key opens the vault. You can set a new master password later."}
      </p>
      <TextField label="Email" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
      <PasswordField
        label="Recovery key"
        name="recovery"
        value={recovery}
        onChange={setRecovery}
        autoComplete="off"
        hint={`Preview key: ${TEST_LOGIN.recovery}`}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      {result && <p className="rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{result}</p>}
      <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
        {busy ? "Checking…" : mode === "drill" ? "Run recovery drill" : "Unlock with recovery key"}
      </button>
      <p className="text-sm text-muted">
        Remembered it?{" "}
        <Link href="/sign-in" className="text-cyan">
          Sign in
        </Link>
      </p>
    </form>
  );
}
