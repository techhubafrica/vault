"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, LogoMark } from "@/components/ui/Logo";
import { Portrait } from "@/components/ui/Portrait";
import { clearExtraItems } from "@/components/vault/data";
import { clearVaultFiles } from "@/components/vault/vault-files";
import { nameFromEmail, readSession, TEST_LOGIN, writeSession, type DemoSession } from "@/lib/demo-session";
import { ensureVault } from "@/lib/vault-crypto";
import { EMAIL } from "./fields";

const input =
  "h-12 w-full rounded-xl border bg-midnight/80 pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-muted/45 focus:border-cyan/60 focus:shadow-[0_0_0_4px_rgb(228_196_138/0.12)]";

export function SignInForm() {
  const router = useRouter();
  const [existing, setExisting] = useState<DemoSession | null>(null);
  const [email, setEmail] = useState<string>(TEST_LOGIN.email);
  const [password, setPassword] = useState<string>(TEST_LOGIN.password);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setExisting(readSession());
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    const next: Record<string, string> = {};
    if (!EMAIL.test(trimmed)) next.email = "Enter the email on your account.";
    if (!password) next.password = "Enter your master password.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, password, remember }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        session?: { name: string; email: string };
      };
      if (!res.ok || !payload.session) {
        setErrors({ form: payload.error ?? "That email and master password don't match an active vault account." });
        setBusy(false);
        return;
      }

      const prev = readSession();
      if (!prev || prev.email !== trimmed) {
        clearExtraItems();
        clearVaultFiles();
      }
      const opened = await ensureVault(password, TEST_LOGIN.recovery);
      if (!opened) {
        setErrors({ form: "That master password could not unlock this vault." });
        setBusy(false);
        return;
      }
      writeSession({ name: payload.session.name || nameFromEmail(trimmed), email: payload.session.email }, remember);
      router.push("/vault");
    } catch {
      setErrors({ form: "Unable to reach the vault service. Please try again." });
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-midnight text-ink lg:grid lg:h-dvh lg:grid-cols-2 lg:overflow-hidden">
      <aside className="relative hidden overflow-hidden border-r border-line lg:flex lg:flex-col">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-80" />
        <div className="pointer-events-none absolute -left-24 top-[18%] h-80 w-80 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-4rem] right-[-2rem] h-72 w-72 rounded-full bg-jade/20 blur-3xl" />

        <div className="relative px-10 pt-8 xl:px-14">
          <Link href="/" aria-label="SecureVault home" className="inline-flex">
            <Logo />
          </Link>
        </div>

        <div className="relative flex flex-1 flex-col justify-center px-10 pb-10 xl:px-14">
          <VaultMark />
          <h2 className="mt-10 max-w-md text-[2.6rem] font-semibold leading-[1.05] tracking-tight">
            The vault opens <span className="text-gradient">only for you.</span>
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-soft">
            Passwords, keys, and shared secrets stay locked until this device unlocks them.
          </p>
          <ul className="mt-8 space-y-3">
            {[
              ["On this device", "Designed so vault data is encrypted before it is sent."],
              ["One vault", "Personal logins and developer secrets, side by side."],
              ["Your sessions", "See where you're signed in, and end the ones you don't recognise."],
            ].map(([title, body]) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cyan/15 text-cyan">
                  <CheckIcon />
                </span>
                <span>
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="mt-0.5 block text-sm text-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 rounded-full bg-primary/15 blur-3xl lg:hidden" />
        <div className="relative flex items-center justify-between">
          <Link href="/" aria-label="SecureVault home" className="inline-flex lg:hidden">
            <Logo />
          </Link>
          <Link href="/" className="ml-auto text-sm text-muted transition-colors hover:text-ink">
            Back to site
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[26rem]">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">Secure sign-in</p>
            <h1 className="font-display mt-3 text-[2.35rem] font-medium tracking-tight">Welcome back</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">Use your email and master password to unlock the vault.</p>
            <p className="mt-4 rounded-xl border border-cyan/30 bg-cyan/[0.07] px-3.5 py-3 text-sm leading-relaxed text-soft shadow-[inset_0_1px_0_rgb(255_244_224/0.12)]">
              Studio account: <span className="font-medium text-ink">{TEST_LOGIN.email}</span> · master password <span className="font-medium text-ink">{TEST_LOGIN.password}</span>. Changes persist securely in PostgreSQL.
            </p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-4">
              {existing && (
                <Link
                  href="/vault"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-white/[0.03] px-3.5 py-3 transition hover:border-cyan/40"
                >
                  <Portrait name={existing.name} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">Continue as {existing.name}</span>
                    <span className="block truncate text-xs text-muted">{existing.email}</span>
                  </span>
                  <ArrowIcon />
                </Link>
              )}

              <Field
                label="Email"
                name="email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="username"
                placeholder="you@example.com"
                error={errors.email}
                icon={<MailIcon />}
              />
              <Field
                label="Master password"
                name="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                placeholder="Enter your master password"
                error={errors.password}
                icon={<KeyIcon />}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:text-ink"
                  >
                    {show ? "Hide" : "Show"}
                  </button>
                }
              />

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-soft">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-line accent-cyan"
                  />
                  Keep me signed in
                </label>
                <Link href="/recovery" className="text-sm text-cyan hover:text-ink">
                  Use recovery key
                </Link>
              </div>
              {help && (
                <p className="rounded-xl border border-line bg-white/[0.03] px-3.5 py-3 text-sm leading-relaxed text-muted">
                  A forgotten master password is restored with the recovery key. The drill on the recovery page tests the key without changing the vault.
                </p>
              )}

              {errors.form && <p className="text-sm text-danger">{errors.form}</p>}
              <button
                type="submit"
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-white shadow-[0_10px_40px_-12px_#8d5a2c] transition hover:brightness-110 disabled:opacity-60"
              >
                <LockIcon />
                {busy ? "Unlocking…" : "Unlock vault"}
              </button>
            </form>

            <div className="relative my-7">
              <div className="absolute inset-x-0 top-1/2 border-t border-line" />
              <p className="relative mx-auto w-fit bg-midnight px-3 text-xs uppercase tracking-[0.16em] text-muted">New here?</p>
            </div>
            <Link
              href="/get-started"
              className="flex h-12 items-center justify-center rounded-xl border border-line text-sm font-medium transition hover:border-cyan/40 hover:bg-white/[0.04]"
            >
              Create your vault
            </Link>
            <p className="mt-6 text-center text-xs leading-relaxed text-muted">
              Local preview. Your password is checked in this browser and is never saved or sent.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  name,
  type,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
  icon,
  trailing,
}: {
  label: string;
  name: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  error?: string;
  icon: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-soft">
        {label}
      </label>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">{icon}</span>
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`${input} ${trailing ? "pr-16" : ""} ${error ? "border-danger/70" : "border-line"}`}
        />
        {trailing}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function VaultMark() {
  return (
    <div className="flex items-center gap-8" aria-hidden="true">
      <div className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl border border-line bg-navy">
        <LogoMark id="vault-lock" className="h-12 w-12" />
      </div>
      <div className="flex flex-col items-start gap-2">
        <span className="inline-flex rounded-md border border-line bg-navy px-2.5 py-1 text-xs text-soft">Vault locked</span>
        <span className="inline-flex rounded-md border border-line bg-navy px-2.5 py-1 text-xs text-soft">
          Key stays on this device
        </span>
      </div>
    </div>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.6" />
      <path d="m2.5 4.5 5.5 4 5.5-4" strokeLinejoin="round" />
    </svg>
  );
}
function KeyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="6" cy="8" r="2.4" />
      <path d="M8.2 8H14M12 8v1.8" />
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
function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="m2.5 6.2 2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0 text-cyan" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
