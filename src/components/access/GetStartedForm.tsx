"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearExtraItems } from "@/components/vault/data";
import { clearVaultFiles } from "@/components/vault/vault-files";
import { writeSession } from "@/lib/demo-session";
import { copyText } from "@/lib/clipboard";
import { createVault, makeRecoveryKey } from "@/lib/vault-crypto";
import { EMAIL, PasswordField, TextField, primaryButton } from "./fields";

const STEPS = ["Account", "Recovery key"];

export function GetStartedForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [master, setMaster] = useState("");
  const [masterConfirm, setMasterConfirm] = useState("");
  const [ack, setAck] = useState(false);
  const [saved, setSaved] = useState(false);
  const [recovery, setRecovery] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function account(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter the name you want the vault to use.";
    if (!EMAIL.test(email.trim())) next.email = "Enter a valid email address.";
    if (master.length < 12) next.master = "Use at least 12 characters.";
    if (masterConfirm !== master) next.masterConfirm = "Those passwords don't match.";
    if (!ack) next.ack = "Confirm that you understand the recovery limit.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setRecovery((current) => current ?? makeRecoveryKey());
    setStep(1);
  }

  async function copyKey() {
    if (!recovery) return;
    const ok = await copyText(recovery);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 1600);
  }

  async function finish(e: FormEvent) {
    e.preventDefault();
    if (!saved) {
      setErrors({ saved: "Confirm that you've saved this recovery key." });
      return;
    }
    if (!recovery) return;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: master,
          recovery,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string; session?: { name: string; email: string } };
      if (!res.ok || !payload.session) {
        setErrors({ saved: payload.error ?? "Could not create your vault account." });
        setBusy(false);
        return;
      }
      clearExtraItems();
      clearVaultFiles();
      await createVault(master, recovery);
      writeSession({ name: payload.session.name, email: payload.session.email }, true);
      router.push("/vault");
    } catch {
      setErrors({ saved: "Unable to reach the vault service. Please try again." });
      setBusy(false);
    }
  }

  return (
    <div>
      <ol className="mb-8 grid grid-cols-2 gap-2" aria-label="Setup progress">
        {STEPS.map((label, i) => (
          <li key={label}>
            <div className={`h-1 rounded-full ${i <= step ? "bg-cyan" : "bg-white/10"}`} />
            <p className={`mt-2 text-[11px] sm:text-xs ${i === step ? "text-ink" : "text-muted"}`}>
              <span className="font-mono text-cyan">0{i + 1}</span> {label}
            </p>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form onSubmit={account} noValidate className="space-y-5">
          <TextField label="Name" name="name" value={name} onChange={setName} autoComplete="name" error={errors.name} />
          <TextField
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email}
          />
          <PasswordField
            label="Master password"
            name="master"
            value={master}
            onChange={setMaster}
            autoComplete="new-password"
            error={errors.master}
            hint="At least 12 characters. This is the only password. It never leaves this device."
          />
          <PasswordField
            label="Confirm master password"
            name="master-confirm"
            value={masterConfirm}
            onChange={setMasterConfirm}
            autoComplete="new-password"
            error={errors.masterConfirm}
          />
          <label className="flex items-start gap-3 text-sm leading-relaxed text-soft">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 accent-cyan" />
            I understand a forgotten master password can be restored only with the recovery key.
          </label>
          {errors.ack && <p className="text-xs text-danger">{errors.ack}</p>}
          <button type="submit" className={`${primaryButton} w-full`}>
            Create recovery key
          </button>
          <p className="text-sm text-muted">
            Already previewing?{" "}
            <Link href="/sign-in" className="text-cyan">
              Sign in
            </Link>
          </p>
        </form>
      )}

      {step === 1 && recovery && (
        <form onSubmit={finish} className="space-y-5">
          <p className="text-sm leading-relaxed text-muted">
            This 128-bit recovery key can unlock the vault if you forget the master password. Write it down. It is shown once.
          </p>
          <p className="rounded-2xl border border-line bg-midnight/50 px-4 py-4 text-center font-mono text-sm tracking-[0.12em] text-cyan">
            {recovery}
          </p>
          <button type="button" onClick={copyKey} className="text-sm text-cyan">
            {copied ? "Copied" : "Copy recovery key"}
          </button>
          <label className="flex items-start gap-3 text-sm leading-relaxed text-soft">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-1 accent-cyan" />
            I&apos;ve saved this recovery key.
          </label>
          {errors.saved && <p className="text-xs text-danger">{errors.saved}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="rounded-xl border border-line px-4 py-3 text-sm text-ink hover:bg-white/5">
              Back
            </button>
            <button type="submit" disabled={busy} className={`${primaryButton} flex-1`}>
              {busy ? "Creating vault…" : "Open your vault"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
