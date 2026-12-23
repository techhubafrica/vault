"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  PLANS,
  loadAdmin,
  orgById,
  patchSubscription,
  planById,
  saveAdmin,
  setOrgPlan,
  setSeats,
  subscriptionFor,
  type AdminState,
} from "@/components/admin/data";

const CARDS = [
  { brand: "Visa", last4: "4242", exp: "08/28" },
  { brand: "Mastercard", last4: "4444", exp: "11/27" },
] as const;

export function AccountRoom({ email, name }: { email: string; name: string }) {
  const [data, setData] = useState<AdminState | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [billingEmail, setBillingEmail] = useState("");

  useEffect(() => {
    const loaded = loadAdmin();
    setData(loaded);
    const org = loaded.orgs.find((entry) => entry.owner === email) ?? loaded.orgs.find((entry) => entry.id === "northwind");
    const sub = org ? subscriptionFor(loaded, org.id) : null;
    setBillingEmail(sub?.email ?? email);
  }, [email]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 2600);
    return () => window.clearTimeout(timer);
  }, [flash]);

  if (!data) {
    return <p className="px-6 py-10 text-sm text-muted">Opening the account…</p>;
  }

  const org = data.orgs.find((entry) => entry.owner === email) ?? orgById(data, "northwind");
  const sub = org ? subscriptionFor(data, org.id) : null;
  if (!org || !sub) {
    return <p className="px-6 py-10 text-sm text-muted">This account has no subscription on file.</p>;
  }

  const plan = planById(org.planId);
  const owner = org.owner === email;
  const invoices = data.invoices.filter((invoice) => invoice.orgId === org.id);

  function commit(next: AdminState, message: string) {
    if (next === data) return;
    saveAdmin(next);
    setData(next);
    setFlash(message);
  }

  function saveEmail(event: FormEvent) {
    event.preventDefault();
    const trimmed = billingEmail.trim();
    if (!trimmed.includes("@")) {
      setFlash("Enter a billing email.");
      return;
    }
    commit(patchSubscription(data!, org!.id, { email: trimmed }, name, "Updated billing email"), "Billing email saved.");
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="vx-hero rounded-[1.85rem] border border-line px-5 py-6 sm:px-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">{org.name}</p>
        <h1 className="mt-2 text-3xl">Subscription</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          {owner
            ? "You own this organization. Plan, seats, and the card on file live here. Vault records stay private."
            : "Only the owner can change the subscription. You can still see the plan."}
        </p>
        {flash && (
          <p className="mt-4 rounded-xl border border-cyan/30 bg-cyan/10 px-3 py-2 text-xs text-cyan" role="status">
            {flash}
          </p>
        )}
        </div>

        <section className="relative mt-6 overflow-hidden rounded-3xl border border-cyan/25 bg-gradient-to-br from-cyan/15 via-navy to-midnight p-5 shadow-[0_24px_60px_-30px_rgb(228_196_138/0.6)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">Current plan</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight">{plan.name}</h2>
              <p className="mt-1 text-sm text-soft">{plan.summary}</p>
            </div>
            <p className="font-mono text-lg text-cyan">{sub.monthly === 0 ? plan.price : `$${sub.monthly} / month`}</p>
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <Fact label="Seats" value={`${org.seats}${plan.seatCap ? ` of ${plan.seatCap}` : ""}`} />
            <Fact label="Renews" value={sub.cancelAtEnd ? "Cancels then" : sub.renewal} />
            <Fact label="Ciphertext" value={sub.storage} />
          </dl>
        </section>

        <section className="mt-4 rounded-2xl border border-line bg-navy/50 p-5">
          <h2 className="text-sm font-medium">Plan and seats</h2>
          <label className="mt-3 block text-xs text-muted">
            Plan
            <select
              value={org.planId}
              disabled={!owner}
              onChange={(event) => {
                const next = planById(event.target.value);
                commit(setOrgPlan(data, org.id, event.target.value, name), `${org.name} is now on ${next.name}.`);
              }}
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-midnight px-3 text-sm text-ink outline-none focus:border-cyan/50 disabled:opacity-60"
            >
              {PLANS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name} · {entry.price}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm">Billed seats</p>
              <p className="text-xs text-muted">{plan.seatCap ? `Up to ${plan.seatCap} on ${plan.name}.` : "No seat cap on this plan."}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!owner || org.seats <= 1}
                onClick={() => commit(setSeats(data, org.id, org.seats - 1, name), "Seat count updated.")}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-lg disabled:opacity-40"
                aria-label="Remove a seat"
              >
                −
              </button>
              <span className="w-8 text-center font-mono text-sm">{org.seats}</span>
              <button
                type="button"
                disabled={!owner || (plan.seatCap !== null && org.seats >= plan.seatCap)}
                onClick={() => commit(setSeats(data, org.id, org.seats + 1, name), "Seat count updated.")}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-lg disabled:opacity-40"
                aria-label="Add a seat"
              >
                +
              </button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["Monthly", "Yearly"] as const).map((interval) => (
              <button
                key={interval}
                type="button"
                disabled={!owner}
                aria-pressed={sub.interval === interval}
                onClick={() => commit(patchSubscription(data, org.id, { interval }, name, "Changed billing interval"), `Billed ${interval.toLowerCase()}.`)}
                className={`rounded-full border px-3 py-1 text-xs disabled:opacity-50 ${sub.interval === interval ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line text-muted"}`}
              >
                {interval}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-line bg-navy/50 p-5">
          <h2 className="text-sm font-medium">Payment</h2>
          <p className="mt-2 text-sm text-soft">
            {sub.brand} ···· {sub.last4}
            <span className="text-muted"> · expires {sub.exp}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {CARDS.map((card) => (
              <button
                key={card.last4}
                type="button"
                disabled={!owner || sub.last4 === card.last4}
                onClick={() => commit(patchSubscription(data, org.id, { brand: card.brand, last4: card.last4, exp: card.exp }, name, "Updated card"), `${card.brand} ···· ${card.last4} is on file.`)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink disabled:opacity-40"
              >
                Use {card.brand} {card.last4}
              </button>
            ))}
            <button
              type="button"
              disabled={!owner}
              onClick={() =>
                commit(
                  patchSubscription(data, org.id, { cancelAtEnd: !sub.cancelAtEnd }, name, sub.cancelAtEnd ? "Resumed renewal" : "Scheduled cancellation"),
                  sub.cancelAtEnd ? "The subscription will renew." : `It ends after ${sub.renewal}. The vault stays until then.`,
                )
              }
              className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink disabled:opacity-40"
            >
              {sub.cancelAtEnd ? "Resume renewal" : "Cancel at period end"}
            </button>
          </div>
          <form onSubmit={saveEmail} className="mt-4">
            <label className="block text-xs text-muted">
              Billing email
              <input
                type="email"
                value={billingEmail}
                disabled={!owner}
                onChange={(event) => setBillingEmail(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-midnight px-3 text-sm text-ink outline-none focus:border-cyan/50 disabled:opacity-60"
              />
            </label>
            <button type="submit" disabled={!owner} className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white hover:brightness-110 disabled:opacity-40">
              Save email
            </button>
          </form>
        </section>

        <section className="mt-4 rounded-2xl border border-line bg-navy/50 p-5">
          <h2 className="text-sm font-medium">Invoices</h2>
          {invoices.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No invoices yet. The trial does not bill.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {invoices.map((invoice) => (
                <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-mono text-xs text-muted">{invoice.number}</span>
                    <span className="mt-0.5 block">
                      {invoice.issued} · {invoice.status}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-medium">{invoice.amount}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const receipt = `${invoice.number} · ${org.name} · ${invoice.amount} · ${invoice.status} · ${invoice.issued}`;
                        void navigator.clipboard?.writeText(receipt).then(
                          () => setFlash("Receipt copied."),
                          () => setFlash(receipt),
                        );
                      }}
                      className="text-xs text-cyan"
                    >
                      Copy receipt
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-midnight/40 px-3 py-2">
      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</dt>
      <dd className="mt-1 truncate text-sm">{value}</dd>
    </div>
  );
}
