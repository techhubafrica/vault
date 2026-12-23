"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Portrait } from "@/components/ui/Portrait";
import { EMAIL } from "@/components/access/fields";
import { OPERATOR_LOGIN, readOperatorSession, writeOperatorSession, type OperatorSession } from "@/lib/operator-session";
import { ConsoleStage } from "./ConsoleScene";

const REGIONS = [
  { status: "healthy", city: "Frankfurt", latency: "18 ms" },
  { status: "healthy", city: "Dublin", latency: "22 ms" },
  { status: "healthy", city: "Virginia", latency: "31 ms" },
  { status: "healthy", city: "Oregon", latency: "44 ms" },
  { status: "degraded", city: "Singapore", latency: "240 ms" },
];

export function OperatorSignIn() {
  const router = useRouter();
  const [existing, setExisting] = useState<OperatorSession | null>(null);
  const [email, setEmail] = useState<string>(OPERATOR_LOGIN.email);
  const [password, setPassword] = useState<string>(OPERATOR_LOGIN.password);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setExisting(readOperatorSession());
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL.test(trimmed) || !password) {
      setError("Enter the operator email and passphrase.");
      return;
    }
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, password, remember }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        session?: { name: string; email: string };
      };
      if (!res.ok || !payload.session) {
        setError(payload.error ?? "That email and passphrase don't match an active operator.");
        return;
      }
      writeOperatorSession({ name: payload.session.name, email: payload.session.email }, remember);
      router.push("/admin");
    } catch {
      setError("Could not reach the operator authentication service.");
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-midnight text-ink">
      <div className="relative z-10 flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="flex items-start justify-between px-5 pt-6 sm:px-10 lg:flex-col lg:justify-between lg:px-12 lg:py-10">
          <Link href="/" aria-label="SecureVault home" className="inline-flex">
            <Logo />
          </Link>
          <div className="hidden max-w-md pb-8 lg:block">
            <p className="text-xs text-muted">Operator console</p>
            <h1 className="font-display mt-3 text-4xl font-medium tracking-tight">The service stays outside the vault.</h1>
            <p className="mt-3 text-sm leading-relaxed text-soft">
              This entrance is for the people who run SecureVault. It does not unlock a member vault, and it never asks for a master password.
            </p>
            <div className="mt-8 max-w-sm">
              <ConsoleStage regions={REGIONS} />
            </div>
          </div>
        </div>

        <main className="flex flex-1 items-center px-4 py-8 sm:px-8 lg:px-0 lg:py-6 lg:pr-6">
          <div className="cine-card cine-card-center w-full rounded-3xl p-6 sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">Platform console</p>
            <h2 className="font-display mt-3 text-3xl font-medium tracking-tight">Operator sign-in</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">Use the console email and passphrase. Member credentials stay on the vault sign-in.</p>
            <p className="mt-4 rounded-xl border border-cyan/25 bg-cyan/[0.07] px-3.5 py-3 text-sm leading-relaxed text-soft">
              Operator login: <span className="font-medium text-ink">{OPERATOR_LOGIN.email}</span> for both fields.
            </p>

            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              {existing && (
                <button
                  type="button"
                  onClick={() => router.push("/admin")}
                  className="flex w-full items-center gap-3 rounded-2xl border border-cyan/30 bg-cyan/[0.06] px-3.5 py-3 text-left hover:border-cyan/50"
                >
                  <Portrait name={existing.name} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">Continue as {existing.name}</span>
                    <span className="block truncate text-xs text-muted">{existing.email}</span>
                  </span>
                </button>
              )}

              <label className="block text-sm">
                <span className="text-soft">Work email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 h-12 w-full rounded-xl border border-line bg-midnight/80 px-4 text-[15px] outline-none focus:border-cyan/60 focus:shadow-[0_0_0_4px_rgb(228_196_138/0.12)]"
                />
              </label>
              <label className="block text-sm">
                <span className="text-soft">Console passphrase</span>
                <span className="relative mt-1.5 block">
                  <input
                    type={show ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-12 w-full rounded-xl border border-line bg-midnight/80 px-4 pr-16 text-[15px] outline-none focus:border-cyan/60 focus:shadow-[0_0_0_4px_rgb(228_196_138/0.12)]"
                  />
                  <button type="button" onClick={() => setShow((value) => !value)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs text-muted hover:text-ink">
                    {show ? "Hide" : "Show"}
                  </button>
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-sm text-soft">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-4 w-4 rounded border-line accent-cyan" />
                Keep this console signed in
              </label>

              {error && <p className="text-sm text-danger">{error}</p>}

              <button type="submit" className="flex h-12 w-full items-center justify-center rounded-xl bg-cyan text-sm font-semibold text-midnight transition hover:bg-cyan/80">
                Enter console
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed text-muted">
              Member of a vault?{" "}
              <Link href="/sign-in" className="text-cyan hover:text-ink">
                Use the vault sign-in
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
