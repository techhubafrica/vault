"use client";

import { useState, type ReactNode } from "react";
import { Portrait } from "@/components/ui/Portrait";
import {
  orgById,
  regionById,
  subscriptionFor,
  type AdminState,
  type DataRequest,
  type Invoice,
  type Ticket,
} from "./data";

const PILL: Record<string, string> = {
  paid: "border-success/40 bg-success/10 text-success",
  due: "border-warning/40 bg-warning/10 text-warning",
  failed: "border-danger/40 bg-danger/10 text-danger",
  refunded: "border-line bg-white/5 text-muted",
  open: "border-danger/40 bg-danger/10 text-danger",
  waiting: "border-warning/40 bg-warning/10 text-warning",
  resolved: "border-success/40 bg-success/10 text-success",
  active: "border-success/40 bg-success/10 text-success",
  disabled: "border-line bg-white/5 text-muted",
  running: "border-cyan/40 bg-cyan/10 text-cyan",
  ok: "border-success/40 bg-success/10 text-success",
  draft: "border-line bg-white/5 text-muted",
  published: "border-cyan/40 bg-cyan/10 text-cyan",
  pending: "border-warning/40 bg-warning/10 text-warning",
  approved: "border-success/40 bg-success/10 text-success",
  declined: "border-danger/40 bg-danger/10 text-danger",
  export: "border-cyan/40 bg-cyan/10 text-cyan",
  deletion: "border-danger/40 bg-danger/10 text-danger",
};

function Pill({ value, children }: { value: string; children: ReactNode }) {
  return <span className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${PILL[value] ?? "border-line text-muted"}`}>{children}</span>;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-8 sm:py-6">{children}</div>
    </div>
  );
}

function Filters({ names, value, onChange }: { names: string[]; value: string; onChange: (value: string) => void }) {
  const current = names.includes(value) ? value : names[0];
  return (
    <div className="flex gap-2 overflow-x-auto">
      {names.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={current === name}
          onClick={() => onChange(name)}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs ${current === name ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line text-muted hover:text-ink"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);
}

export function BillingPanel({
  data,
  query,
  filter,
  onFilter,
  onOpenOrg,
  onMarkPaid,
  onRefund,
  onClearCancel,
}: {
  data: AdminState;
  query: string;
  filter: string;
  onFilter: (value: string) => void;
  onOpenOrg: (id: string) => void;
  onMarkPaid: (invoice: Invoice) => void;
  onRefund: (invoice: Invoice) => void;
  onClearCancel: (orgId: string) => void;
}) {
  const filters = ["Attention", "Paid", "All"];
  const active = filters.includes(filter) ? filter : "Attention";
  const needle = query.trim().toLowerCase();
  const rows = data.invoices.filter((invoice) => {
    const org = orgById(data, invoice.orgId);
    const statusOk = active === "All" || (active === "Paid" ? invoice.status === "paid" : invoice.status === "due" || invoice.status === "failed");
    const hay = `${invoice.number} ${invoice.status} ${org?.name ?? ""}`.toLowerCase();
    return statusOk && (!needle || hay.includes(needle));
  });
  const collected = data.invoices.filter((invoice) => invoice.status === "paid").reduce((sum, invoice) => sum + invoice.cents, 0);
  const recurring = data.subscriptions.reduce((sum, entry) => sum + (orgById(data, entry.orgId)?.status === "suspended" ? 0 : entry.monthly), 0);

  return (
    <Shell>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Monthly run rate" value={money(recurring * 100)} hint="Active subscriptions" />
        <Stat label="Collected" value={money(collected)} hint="Paid invoices" />
        <Stat label="Needs a card" value={String(data.invoices.filter((invoice) => invoice.status === "failed" || invoice.status === "due").length)} hint="Due or failed" />
      </div>
      <div className="mt-5">
        <Filters names={filters} value={active} onChange={onFilter} />
      </div>
      <ul className="mt-3 space-y-3">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-muted">No invoices match this view.</li>}
        {rows.map((invoice) => {
          const org = orgById(data, invoice.orgId);
          const sub = org ? subscriptionFor(data, org.id) : null;
          return (
            <li key={invoice.id} className="rounded-2xl border border-line bg-navy/50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Pill value={invoice.status}>{invoice.status}</Pill>
                <span className="font-mono text-[11px] text-muted">{invoice.number}</span>
                <span className="ml-auto text-sm font-medium">{invoice.amount}</span>
              </div>
              <p className="mt-2 text-sm">
                {org?.name} · {invoice.issued}
              </p>
              {sub && (
                <p className="mt-1 text-xs text-muted">
                  {sub.brand} ···· {sub.last4} · renews {sub.renewal}
                  {sub.cancelAtEnd ? " · cancels at period end" : ""}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {org && (
                  <button type="button" onClick={() => onOpenOrg(org.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                    {org.name}
                  </button>
                )}
                {(invoice.status === "due" || invoice.status === "failed") && (
                  <button type="button" onClick={() => onMarkPaid(invoice)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
                    {invoice.status === "failed" ? "Retry and mark paid" : "Mark paid"}
                  </button>
                )}
                {invoice.status === "paid" && (
                  <button type="button" onClick={() => onRefund(invoice)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                    Refund
                  </button>
                )}
                {sub?.cancelAtEnd && org && (
                  <button type="button" onClick={() => onClearCancel(org.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                    Resume renewal
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

export function SupportPanel({
  data,
  query,
  filter,
  onFilter,
  onOpenOrg,
  onReply,
  onResolve,
  onReopen,
}: {
  data: AdminState;
  query: string;
  filter: string;
  onFilter: (value: string) => void;
  onOpenOrg: (id: string) => void;
  onReply: (ticket: Ticket, reply: string) => void;
  onResolve: (ticket: Ticket) => void;
  onReopen: (ticket: Ticket) => void;
}) {
  const filters = ["Open", "Waiting", "Resolved", "All"];
  const active = filters.includes(filter) ? filter : "Open";
  const needle = query.trim().toLowerCase();
  const rows = data.tickets.filter((ticket) => {
    const org = orgById(data, ticket.orgId);
    const statusOk = active === "All" || ticket.status === active.toLowerCase();
    const hay = `${ticket.subject} ${ticket.from} ${ticket.body} ${org?.name ?? ""}`.toLowerCase();
    return statusOk && (!needle || hay.includes(needle));
  });

  return (
    <Shell>
      <Filters names={filters} value={active} onChange={onFilter} />
      <ul className="mt-3 space-y-3">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-muted">No tickets match this view.</li>}
        {rows.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} data={data} onOpenOrg={onOpenOrg} onReply={onReply} onResolve={onResolve} onReopen={onReopen} />
        ))}
      </ul>
    </Shell>
  );
}

function TicketCard({
  ticket,
  data,
  onOpenOrg,
  onReply,
  onResolve,
  onReopen,
}: {
  ticket: Ticket;
  data: AdminState;
  onOpenOrg: (id: string) => void;
  onReply: (ticket: Ticket, reply: string) => void;
  onResolve: (ticket: Ticket) => void;
  onReopen: (ticket: Ticket) => void;
}) {
  const org = orgById(data, ticket.orgId);
  const [draft, setDraft] = useState(ticket.reply ?? "");
  return (
    <li className="rounded-2xl border border-line bg-navy/50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Pill value={ticket.status}>{ticket.status}</Pill>
        <span className="font-mono text-[11px] text-muted">{ticket.opened}</span>
      </div>
      <h2 className="mt-2 text-base font-medium">{ticket.subject}</h2>
      <p className="mt-1 text-xs text-muted">
        {ticket.from}
        {org ? ` · ${org.name}` : ""}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-soft">{ticket.body}</p>
      <label className="mt-3 block text-xs text-muted">
        Reply
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={2}
          className="mt-1 w-full resize-y rounded-xl border border-line bg-midnight/60 px-3 py-2 text-sm text-ink outline-none focus:border-cyan/50"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => onReply(ticket, draft)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
          Send reply
        </button>
        {ticket.status !== "resolved" ? (
          <button type="button" onClick={() => onResolve(ticket)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
            Resolve
          </button>
        ) : (
          <button type="button" onClick={() => onReopen(ticket)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
            Reopen
          </button>
        )}
        {org && (
          <button type="button" onClick={() => onOpenOrg(org.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
            {org.name}
          </button>
        )}
      </div>
    </li>
  );
}

export function OperatorsPanel({ data, onToggle }: { data: AdminState; onToggle: (id: string, status: "active" | "disabled") => void }) {
  return (
    <Shell>
      <p className="text-sm text-muted">People who can open this console. Disabling one ends their operator access. It does not open a vault.</p>
      <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-navy/40">
        {data.operators.map((operator) => (
          <li key={operator.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
            <Portrait name={operator.name} className="h-9 w-9 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {operator.name}
                {operator.self ? <span className="ml-2 font-mono text-[10px] uppercase tracking-wide text-cyan">You</span> : null}
              </p>
              <p className="truncate text-xs text-muted">
                {operator.role} · {operator.email}
              </p>
            </div>
            <Pill value={operator.status}>{operator.status}</Pill>
            {!operator.self && (
              <button
                type="button"
                onClick={() => onToggle(operator.id, operator.status === "active" ? "disabled" : "active")}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink"
              >
                {operator.status === "active" ? "Disable" : "Restore"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Shell>
  );
}

export function JobsPanel({ data, onRetry }: { data: AdminState; onRetry: (id: string) => void }) {
  return (
    <Shell>
      <p className="text-sm text-muted">Background passes over ciphertext. A retry does not decrypt anything.</p>
      <ul className="mt-4 space-y-3">
        {data.jobs.map((job) => {
          const region = regionById(data, job.regionId);
          return (
            <li key={job.id} className="rounded-2xl border border-line bg-navy/50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Pill value={job.status}>{job.status}</Pill>
                <h2 className="text-sm font-medium">{job.name}</h2>
                <span className="ml-auto font-mono text-[11px] text-muted">{job.when}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{region ? `${region.city} · ${region.name}` : job.regionId}</p>
              <p className="mt-2 text-sm text-soft">{job.detail}</p>
              {job.status !== "ok" && (
                <button type="button" onClick={() => onRetry(job.id)} className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
                  Retry
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

export function NoticesPanel({
  data,
  onPublish,
  onRetract,
  onDraft,
}: {
  data: AdminState;
  onPublish: (id: string) => void;
  onRetract: (id: string) => void;
  onDraft: (title: string, body: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <Shell>
      <form
        className="rounded-2xl border border-line bg-navy/50 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          onDraft(title, body);
          setTitle("");
          setBody("");
        }}
      >
        <h2 className="text-sm font-medium">Draft a notice</h2>
        <p className="mt-1 text-xs text-muted">Shown to organizations. It never includes vault contents.</p>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title"
          className="mt-3 w-full rounded-xl border border-line bg-midnight/60 px-3 py-2 text-sm outline-none focus:border-cyan/50"
        />
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={2}
          placeholder="What should people know?"
          className="mt-2 w-full resize-y rounded-xl border border-line bg-midnight/60 px-3 py-2 text-sm outline-none focus:border-cyan/50"
        />
        <button type="submit" className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
          Save draft
        </button>
      </form>
      <ul className="mt-4 space-y-3">
        {data.notices.map((notice) => (
          <li key={notice.id} className="rounded-2xl border border-line bg-navy/40 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Pill value={notice.status}>{notice.status}</Pill>
              <span className="text-xs text-muted">{notice.audience}</span>
            </div>
            <h2 className="mt-2 text-sm font-medium">{notice.title}</h2>
            <p className="mt-1 text-sm text-soft">{notice.body}</p>
            <button
              type="button"
              onClick={() => (notice.status === "published" ? onRetract(notice.id) : onPublish(notice.id))}
              className="mt-3 rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink"
            >
              {notice.status === "published" ? "Retract" : "Publish"}
            </button>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

export function RequestsPanel({
  data,
  query,
  filter,
  onFilter,
  onOpenOrg,
  onDecide,
}: {
  data: AdminState;
  query: string;
  filter: string;
  onFilter: (value: string) => void;
  onOpenOrg: (id: string) => void;
  onDecide: (request: DataRequest, status: "approved" | "declined") => void;
}) {
  const filters = ["Pending", "Approved", "Declined", "All"];
  const active = filters.includes(filter) ? filter : "Pending";
  const needle = query.trim().toLowerCase();
  const rows = data.requests.filter((request) => {
    const org = orgById(data, request.orgId);
    const statusOk = active === "All" || request.status === active.toLowerCase();
    const hay = `${request.kind} ${request.from} ${request.detail} ${org?.name ?? ""}`.toLowerCase();
    return statusOk && (!needle || hay.includes(needle));
  });

  return (
    <Shell>
      <p className="text-sm text-muted">Export and deletion requests. Approving one records the decision. It does not reveal a vault.</p>
      <div className="mt-4">
        <Filters names={filters} value={active} onChange={onFilter} />
      </div>
      <ul className="mt-3 space-y-3">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-muted">No requests match this view.</li>}
        {rows.map((request) => {
          const org = orgById(data, request.orgId);
          return (
            <li key={request.id} className="rounded-2xl border border-line bg-navy/50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Pill value={request.kind}>{request.kind}</Pill>
                <Pill value={request.status}>{request.status}</Pill>
                <span className="font-mono text-[11px] text-muted">{request.opened}</span>
              </div>
              <p className="mt-2 text-sm font-medium">
                {org?.name} · {request.from}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-soft">{request.detail}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {org && (
                  <button type="button" onClick={() => onOpenOrg(org.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                    {org.name}
                  </button>
                )}
                {request.status === "pending" && (
                  <>
                    <button type="button" onClick={() => onDecide(request, "approved")} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
                      Approve
                    </button>
                    <button type="button" onClick={() => onDecide(request, "declined")} className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs text-danger">
                      Decline
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="vx-plate rounded-2xl border border-line bg-navy/70 p-4">
      <p className="font-mono text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-soft">{label}</p>
      <p className="mt-1 text-[11px] text-muted">{hint}</p>
    </div>
  );
}
