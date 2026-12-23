"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Portrait } from "@/components/ui/Portrait";
import { clearOperatorSession, readOperatorSession, type OperatorSession } from "@/lib/operator-session";
import {
  PLANS,
  accountById,
  accountsIn,
  loadAdmin,
  orgById,
  planById,
  regionById,
  restoreOrg,
  revokeSession,
  saveAdmin,
  setAccountStatus,
  setFlag,
  setIncidentStatus,
  setMaintenance,
  setOrgPlan,
  setRegionStatus,
  setInvoiceStatus,
  setNoticeStatus,
  setOperatorStatus,
  setRequestStatus,
  setTicketStatus,
  suspendOrg,
  addNotice,
  patchSubscription,
  replyTicket,
  retryJob,
  type Account,
  type AdminState,
  type Incident,
  type Organization,
  type RegionStatus,
} from "./data";
import { ConsoleStage } from "./ConsoleScene";
import { BillingPanel, JobsPanel, NoticesPanel, OperatorsPanel, RequestsPanel, SupportPanel } from "./ops";

type SectionId =
  | "overview"
  | "organizations"
  | "accounts"
  | "sessions"
  | "security"
  | "billing"
  | "plans"
  | "support"
  | "requests"
  | "operators"
  | "jobs"
  | "notices"
  | "system";

const NAV: { group: string; ids: SectionId[] }[] = [
  { group: "Command", ids: ["overview"] },
  { group: "Directory", ids: ["organizations", "accounts"] },
  { group: "Access", ids: ["sessions", "security"] },
  { group: "Commerce", ids: ["billing", "plans"] },
  { group: "Care", ids: ["support", "requests"] },
  { group: "Platform", ids: ["operators", "jobs", "notices", "system"] },
];

const SECTIONS: { id: SectionId; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "What the service is doing" },
  { id: "organizations", label: "Organizations", hint: "Tenants, plans, and whether they can sign in" },
  { id: "accounts", label: "Accounts", hint: "People who can unlock a vault" },
  { id: "sessions", label: "Sessions", hint: "Browsers and devices with an open vault" },
  { id: "security", label: "Security", hint: "Incidents and the audit trail" },
  { id: "billing", label: "Billing", hint: "Invoices, cards, and renewals" },
  { id: "plans", label: "Plans", hint: "What each organization is billed for" },
  { id: "support", label: "Support", hint: "Questions from organizations" },
  { id: "requests", label: "Requests", hint: "Export and deletion decisions" },
  { id: "operators", label: "Operators", hint: "Who can open this console" },
  { id: "jobs", label: "Jobs", hint: "Sync, backup, and key wrap" },
  { id: "notices", label: "Notices", hint: "What organizations are told" },
  { id: "system", label: "System", hint: "Regions, flags, and maintenance" },
];

const QUIET = new Set<SectionId>(["overview", "plans", "operators", "jobs", "notices", "system"]);

const SECTION_KEY = "sv-admin-section";

const PILL: Record<string, string> = {
  active: "border-success/40 bg-success/10 text-success",
  trial: "border-cyan/40 bg-cyan/10 text-cyan",
  suspended: "border-danger/40 bg-danger/10 text-danger",
  locked: "border-warning/40 bg-warning/10 text-warning",
  invited: "border-line bg-white/5 text-muted",
  open: "border-danger/40 bg-danger/10 text-danger",
  acknowledged: "border-warning/40 bg-warning/10 text-warning",
  resolved: "border-success/40 bg-success/10 text-success",
  healthy: "border-success/40 bg-success/10 text-success",
  degraded: "border-warning/40 bg-warning/10 text-warning",
  draining: "border-cyan/40 bg-cyan/10 text-cyan",
  critical: "border-danger/40 bg-danger/10 text-danger",
  high: "border-warning/40 bg-warning/10 text-warning",
  medium: "border-cyan/40 bg-cyan/10 text-cyan",
  low: "border-line bg-white/5 text-muted",
  live: "border-success/40 bg-success/10 text-success",
  revoked: "border-line bg-white/5 text-muted",
};

type Pending = {
  title: string;
  body: string;
  label: string;
  danger?: boolean;
  run: () => void;
};

function readSection(): SectionId {
  try {
    const value = sessionStorage.getItem(SECTION_KEY);
    if (SECTIONS.some((section) => section.id === value)) return value as SectionId;
  } catch {
    /* ignore */
  }
  return "overview";
}

function rememberSection(id: SectionId) {
  try {
    sessionStorage.setItem(SECTION_KEY, id);
  } catch {
    /* ignore */
  }
}

function hit(query: string, parts: Array<string | undefined>) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return parts.join(" ").toLowerCase().includes(needle);
}

export function AdminApp() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [operator, setOperator] = useState<OperatorSession | null | undefined>(undefined);
  const [data, setData] = useState<AdminState | null>(null);
  const [section, setSection] = useState<SectionId>("overview");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [notice, setNotice] = useState(true);
  const [flash, setFlash] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [dbSynced, setDbSynced] = useState(false);

  useEffect(() => {
    let active = true;
    const current = readOperatorSession();
    if (!current) {
      router.replace("/admin/sign-in");
      return;
    }
    setOperator(current);
    setData(loadAdmin());
    setSection(readSection());

    fetch("/api/admin/state")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { state?: AdminState } | null) => {
        if (!active || !payload?.state) return;
        setData(payload.state);
        saveAdmin(payload.state);
        setDbSynced(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 2800);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNavOpen(false);
        setPending(null);
      }
      const tag = document.activeElement?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (event.key === "/" && !typing && !QUIET.has(section)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [section]);

  const actor = operator?.name ?? "Operator";

  function commit(next: AdminState, message: string) {
    if (!data || next === data) return;
    saveAdmin(next);
    setData(next);
    setFlash(message);
    setPending(null);
    void fetch("/api/admin/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    })
      .then((res) => {
        if (res.ok) setDbSynced(true);
      })
      .catch(() => {});
  }

  function go(id: SectionId, itemId?: string, nextQuery = "", nextFilter?: string) {
    const resolved =
      nextFilter ??
      (id === "sessions" ? "Live" : id === "security" || id === "support" ? "Open" : id === "billing" ? "Attention" : id === "requests" ? "Pending" : "All");
    setSection(id);
    setQuery(nextQuery);
    setFilter(resolved);
    setSelected(itemId ?? null);
    setMobileDetail(Boolean(itemId));
    setNavOpen(false);
    rememberSection(id);
  }

  function ask(next: Pending) {
    setPending(next);
  }

  function lockConsole() {
    clearOperatorSession();
    void fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    router.push("/admin/sign-in");
  }

  if (!operator || !data) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-sm text-muted">
        <p>Opening the console…</p>
      </div>
    );
  }

  const current = SECTIONS.find((entry) => entry.id === section) ?? SECTIONS[0];
  const searchable = !QUIET.has(section);
  const liveSessions = data.sessions.filter((session) => !session.revoked && !session.console);
  const openIncidents = data.incidents.filter((incident) => incident.status === "open");

  return (
    <div className="vx-app flex h-dvh overflow-hidden text-ink">
      <aside className="hidden h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-r border-line bg-navy/80 shadow-[12px_0_40px_rgb(0_0_0/0.35)] md:flex">
        <Sidebar session={operator} section={section} data={data} onChoose={(id) => go(id)} onLock={lockConsole} />
      </aside>

      {navOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setNavOpen(false)} />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-navy">
            <Sidebar session={operator} section={section} data={data} onChoose={(id) => go(id)} onLock={lockConsole} />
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
              <p className="truncate text-sm font-medium">{current.label}</p>
              <p className="truncate text-xs text-muted">Platform console · {operator.email}</p>
            </div>
            {dbSynced && (
              <span className="hidden items-center gap-2 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-success lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-success vx-live-jade" />
                PostgreSQL
              </span>
            )}
            <Link href="/vault" className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">
              <span className="hidden sm:inline">Open vault</span>
              <span className="sm:hidden">Vault</span>
            </Link>
            <button type="button" onClick={lockConsole} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">
              <LockIcon />
              <span className="hidden lg:inline">Lock</span>
            </button>
          </div>
          {searchable && (
            <div className="px-4 pb-3 sm:px-5">
              <label className="relative block">
                <span className="sr-only">Search {current.label.toLowerCase()}</span>
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                  <SearchIcon />
                </span>
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${current.label.toLowerCase()}`}
                  className="w-full rounded-xl border border-line bg-midnight/50 py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-muted/60 focus:border-cyan/50"
                />
              </label>
            </div>
          )}
        </header>

        {notice && (
          <div className="relative z-10 flex items-start justify-between gap-3 border-b border-line bg-cyan/[0.06] px-4 py-2.5 text-xs leading-relaxed text-soft sm:px-5">
            <p>Local preview of the service console. It never shows vault contents, and changes stay in this tab.</p>
            <button type="button" onClick={() => setNotice(false)} className="shrink-0 text-muted hover:text-ink" aria-label="Dismiss notice">
              <CloseIcon />
            </button>
          </div>
        )}
        {flash && (
          <p className="relative z-10 border-b border-cyan/30 bg-cyan/10 px-4 py-2 text-xs text-cyan sm:px-5" role="status">
            {flash}
          </p>
        )}

        <div key={section} className="vx-enter relative z-10 flex min-h-0 flex-1 flex-col">
          {section === "overview" && <Overview data={data} name={operator.name} onOpen={go} />}
          {section === "organizations" && (
            <Organizations
              data={data}
              query={query}
              filter={filter}
              selectedId={selected}
              mobileDetail={mobileDetail}
              onFilter={setFilter}
              onSelect={(id) => {
                setSelected(id);
                setMobileDetail(true);
              }}
              onBack={() => setMobileDetail(false)}
              onPlan={(id, planId) => {
                const org = orgById(data, id);
                const plan = planById(planId);
                commit(setOrgPlan(data, id, planId, actor), org ? `${org.name} is now on ${plan.name}.` : "Plan updated.");
              }}
              onSuspend={(org) =>
                ask({
                  title: `Suspend ${org.name}?`,
                  body: "Sign-in stops and open vault sessions for this organization end. Ciphertext stays where it is.",
                  label: "Suspend organization",
                  danger: true,
                  run: () => commit(suspendOrg(data, org.id, actor), `${org.name} is suspended.`),
                })
              }
              onRestore={(org) => commit(restoreOrg(data, org.id, actor), `${org.name} can sign in again. Sessions stay ended.`)}
            />
          )}
          {section === "accounts" && (
            <Accounts
              data={data}
              query={query}
              filter={filter}
              selectedId={selected}
              mobileDetail={mobileDetail}
              onFilter={setFilter}
              onSelect={(id) => {
                setSelected(id);
                setMobileDetail(true);
              }}
              onBack={() => setMobileDetail(false)}
              onOpenOrg={(id) => go("organizations", id)}
              onOpenSessions={(name) => go("sessions", undefined, name, "All")}
              onLock={(account) =>
                ask({
                  title: `Lock ${account.name}?`,
                  body: "They cannot unlock a vault, and their open sessions end. The organization owner can still ask you to unlock the account.",
                  label: "Lock account",
                  danger: true,
                  run: () => commit(setAccountStatus(data, account.id, "locked", actor), `${account.name} is locked.`),
                })
              }
              onUnlock={(account) => commit(setAccountStatus(data, account.id, "active", actor), `${account.name} can sign in again.`)}
            />
          )}
          {section === "sessions" && (
            <Sessions
              data={data}
              query={query}
              filter={filter}
              onFilter={setFilter}
              onRevoke={(id) => {
                const session = data.sessions.find((entry) => entry.id === id);
                const account = session ? accountById(data, session.accountId) : null;
                ask({
                  title: "End this session?",
                  body: `${account?.name ?? "This person"} will need to unlock again on ${session?.device ?? "that device"}. The console session stays.`,
                  label: "Revoke session",
                  danger: true,
                  run: () => commit(revokeSession(data, id, actor), "Session ended."),
                });
              }}
            />
          )}
          {section === "security" && (
            <Security
              data={data}
              query={query}
              filter={filter}
              onFilter={setFilter}
              onOpenOrg={(id) => go("organizations", id)}
              onAcknowledge={(incident) => commit(setIncidentStatus(data, incident.id, "acknowledged", actor), "Incident acknowledged.")}
              onResolve={(incident) => commit(setIncidentStatus(data, incident.id, "resolved", actor), "Incident resolved.")}
              onReopen={(incident) => commit(setIncidentStatus(data, incident.id, "open", actor), "Incident reopened.")}
            />
          )}
          {section === "billing" && (
            <BillingPanel
              data={data}
              query={query}
              filter={filter}
              onFilter={setFilter}
              onOpenOrg={(id) => go("organizations", id)}
              onMarkPaid={(invoice) => commit(setInvoiceStatus(data, invoice.id, "paid", actor), `${invoice.number} is paid.`)}
              onRefund={(invoice) =>
                ask({
                  title: `Refund ${invoice.number}?`,
                  body: "The charge is marked refunded. No card is contacted.",
                  label: "Refund invoice",
                  run: () => commit(setInvoiceStatus(data, invoice.id, "refunded", actor), `${invoice.number} refunded.`),
                })
              }
              onClearCancel={(orgId) => {
                const org = orgById(data, orgId);
                commit(patchSubscription(data, orgId, { cancelAtEnd: false }, actor, "Resumed renewal"), org ? `${org.name} will renew.` : "Renewal resumed.");
              }}
            />
          )}
          {section === "plans" && <Plans data={data} onOpenOrg={(id) => go("organizations", id)} />}
          {section === "support" && (
            <SupportPanel
              data={data}
              query={query}
              filter={filter}
              onFilter={setFilter}
              onOpenOrg={(id) => go("organizations", id)}
              onReply={(ticket, reply) => commit(replyTicket(data, ticket.id, reply, actor), "Reply saved.")}
              onResolve={(ticket) => commit(setTicketStatus(data, ticket.id, "resolved", actor), "Ticket resolved.")}
              onReopen={(ticket) => commit(setTicketStatus(data, ticket.id, "open", actor), "Ticket reopened.")}
            />
          )}
          {section === "requests" && (
            <RequestsPanel
              data={data}
              query={query}
              filter={filter}
              onFilter={setFilter}
              onOpenOrg={(id) => go("organizations", id)}
              onDecide={(request, status) => {
                const org = orgById(data, request.orgId);
                const label = status === "approved" ? "Approve" : "Decline";
                ask({
                  title: `${label} this ${request.kind}?`,
                  body:
                    request.kind === "deletion"
                      ? "This records the decision for the organization. Vault contents are not shown or copied."
                      : "This records the decision. The export stays ciphertext for the owner.",
                  label: `${label} request`,
                  danger: status === "declined" || request.kind === "deletion",
                  run: () => commit(setRequestStatus(data, request.id, status, actor), `${org?.name ?? "Request"} ${status}.`),
                });
              }}
            />
          )}
          {section === "operators" && (
            <OperatorsPanel
              data={data}
              onToggle={(id, status) => {
                const person = data.operators.find((entry) => entry.id === id);
                commit(setOperatorStatus(data, id, status, actor), person ? `${person.name} is ${status}.` : "Operator updated.");
              }}
            />
          )}
          {section === "jobs" && <JobsPanel data={data} onRetry={(id) => commit(retryJob(data, id, actor), "Job retried.")} />}
          {section === "notices" && (
            <NoticesPanel
              data={data}
              onPublish={(id) => commit(setNoticeStatus(data, id, "published", actor), "Notice published.")}
              onRetract={(id) => commit(setNoticeStatus(data, id, "draft", actor), "Notice retracted.")}
              onDraft={(title, body) => commit(addNotice(data, title, body, actor), "Draft saved.")}
            />
          )}
          {section === "system" && (
            <System
              data={data}
              onFlag={(id, enabled) => {
                const flag = data.flags.find((entry) => entry.id === id);
                commit(setFlag(data, id, enabled, actor), flag ? `${flag.name} turned ${enabled ? "on" : "off"}.` : "Flag updated.");
              }}
              onMaintenance={(armed) => {
                if (!armed) {
                  commit(setMaintenance(data, false, actor), "Maintenance cleared. Sync can resume.");
                  return;
                }
                ask({
                  title: "Arm maintenance?",
                  body: `${data.maintenance.window}. ${data.maintenance.message}`,
                  label: "Arm maintenance",
                  run: () => commit(setMaintenance(data, true, actor), "Maintenance is armed."),
                });
              }}
              onRegion={(id, status) => {
                const region = regionById(data, id);
                if (!region) return;
                if (status === "healthy") {
                  commit(setRegionStatus(data, id, "healthy", actor), `${region.name} is healthy.`);
                  return;
                }
                ask({
                  title: `Drain ${region.name}?`,
                  body: "New sync to this region pauses. Ciphertext already stored there stays put. Sign-in keeps working through the other regions.",
                  label: "Drain region",
                  run: () => commit(setRegionStatus(data, id, "draining", actor), `${region.name} is draining.`),
                });
              }}
            />
          )}
        </div>
      </div>

      {pending && <Confirm pending={pending} onCancel={() => setPending(null)} />}
      <p className="sr-only" aria-live="polite">
        {`${liveSessions.length} live vault ${liveSessions.length === 1 ? "session" : "sessions"}, ${openIncidents.length} open ${openIncidents.length === 1 ? "incident" : "incidents"}.`}
      </p>
    </div>
  );
}

function Sidebar({
  session,
  section,
  data,
  onChoose,
  onLock,
}: {
  session: OperatorSession;
  section: SectionId;
  data: AdminState;
  onChoose: (id: SectionId) => void;
  onLock: () => void;
}) {
  const counts: Partial<Record<SectionId, number>> = {
    organizations: data.orgs.length,
    accounts: data.accounts.length,
    sessions: data.sessions.filter((entry) => !entry.revoked && !entry.console).length,
    security: data.incidents.filter((entry) => entry.status === "open").length,
    billing: data.invoices.filter((entry) => entry.status === "failed" || entry.status === "due").length,
    support: data.tickets.filter((entry) => entry.status !== "resolved").length,
    requests: data.requests.filter((entry) => entry.status === "pending").length,
    jobs: data.jobs.filter((entry) => entry.status === "failed").length,
  };

  return (
    <>
      <div className="flex items-center justify-between px-4 py-4">
        <Link href="/" aria-label="SecureVault home">
          <Logo />
        </Link>
      </div>
      <div className="px-4 pb-3">
        <div className="rounded-2xl border border-line bg-gradient-to-br from-cyan/10 to-transparent px-3 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">Operator</p>
          <p className="mt-1 truncate text-sm font-semibold">Platform console</p>
          <p className="truncate text-[11px] text-muted">Accounts, billing, and support</p>
        </div>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" aria-label="Console">
        {NAV.map((group) => (
          <div key={group.group} className="mb-5 last:mb-0">
            <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted">{group.group}</p>
            <ul className="space-y-1.5">
              {group.ids.map((id, index) => {
                const entry = SECTIONS.find((sectionEntry) => sectionEntry.id === id);
                if (!entry) return null;
                const active = section === entry.id;
                const count = counts[entry.id];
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
                        <SectionIcon id={entry.id} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-left">{entry.label}</span>
                      {count !== undefined && (
                        <span className={`min-w-5 rounded-full px-1.5 text-center font-mono text-[11px] ${active ? "bg-cyan/20 text-cyan" : "text-muted"}`}>{count}</span>
                      )}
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
        <Link href="/vault" className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-soft hover:bg-white/[0.04] hover:text-ink">
          <VaultIcon />
          Open vault
        </Link>
        <button type="button" onClick={onLock} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-soft hover:bg-white/[0.04] hover:text-ink">
          <LockIcon />
          Lock console
        </button>
      </div>
    </>
  );
}

function Overview({
  data,
  name,
  onOpen,
}: {
  data: AdminState;
  name: string;
  onOpen: (id: SectionId, itemId?: string, query?: string, filter?: string) => void;
}) {
  const live = data.sessions.filter((session) => !session.revoked && !session.console);
  const open = data.incidents.filter((incident) => incident.status === "open");
  const suspended = data.orgs.filter((org) => org.status === "suspended");
  const degraded = data.regions.filter((region) => region.status !== "healthy");
  const watching = degraded.length > 0 || open.length > 0 || data.maintenance.armed;

  const failedBills = data.invoices.filter((invoice) => invoice.status === "failed" || invoice.status === "due").length;
  const openTickets = data.tickets.filter((ticket) => ticket.status !== "resolved").length;
  const metrics: { id: SectionId; label: string; value: string; hint: string; filter?: string }[] = [
    { id: "organizations", label: "Organizations", value: String(data.orgs.length), hint: suspended.length ? `${suspended.length} suspended` : "All can be reached" },
    { id: "accounts", label: "Accounts", value: String(data.accounts.length), hint: `${data.accounts.filter((account) => account.status === "locked").length} locked` },
    { id: "sessions", label: "Live sessions", value: String(live.length), hint: "Vaults unlocked right now", filter: "Live" },
    { id: "security", label: "Open incidents", value: String(open.length), hint: open[0]?.title ?? "Nothing waiting", filter: "Open" },
    { id: "billing", label: "Invoices waiting", value: String(failedBills), hint: "Due or failed cards", filter: "Attention" },
    { id: "support", label: "Support", value: String(openTickets), hint: "Tickets still open", filter: "Open" },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,18rem)_1fr]">
          <ConsoleStage regions={data.regions} className="lg:min-h-72" />
          <div className="vx-hero flex min-h-56 flex-col justify-center rounded-[1.85rem] border border-line p-5 sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">SecureVault operations</p>
            <h1 className="mt-2 text-3xl sm:text-4xl">{watching ? `Needs a look, ${name}` : `Good morning, ${name}`}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              {data.regions.length} regions hold ciphertext. Change a plan, end a session, answer support, or pause sync. Operators cannot open a vault or reset a master password.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Live sessions</p>
                <p className="mt-1 font-mono text-2xl">{live.length}</p>
              </div>
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Open incidents</p>
                <p className="mt-1 font-mono text-2xl">{open.length}</p>
              </div>
              <div className="vx-kpi rounded-2xl border border-line px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Organizations</p>
                <p className="mt-1 font-mono text-2xl">{data.orgs.length}</p>
              </div>
            </div>
          </div>
        </div>

        {data.maintenance.armed && (
          <div className="mt-5 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
            Maintenance is armed for {data.maintenance.window}. {data.maintenance.message}
          </div>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <button key={metric.id} type="button" onClick={() => onOpen(metric.id, undefined, "", metric.filter)} className="vx-plate vx-kpi rounded-[1.35rem] border border-line p-4 text-left">
              <p className="font-mono text-2xl font-semibold tracking-tight">{metric.value}</p>
              <p className="mt-1 text-sm text-soft">{metric.label}</p>
              <p className="mt-1 truncate text-[11px] text-muted">{metric.hint}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="rounded-2xl border border-line bg-navy/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Open incidents</h2>
              <button type="button" onClick={() => onOpen("security", undefined, "", "Open")} className="text-xs text-cyan">
                Security
              </button>
            </div>
            {open.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No open incidents.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {open.map((incident) => {
                  const org = orgById(data, incident.orgId);
                  return (
                    <li key={incident.id}>
                      <button type="button" onClick={() => onOpen("security", undefined, "", "Open")} className="flex w-full items-start gap-3 py-3 text-left">
                        <Pill value={incident.severity}>{incident.severity}</Pill>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{incident.title}</span>
                          <span className="block truncate text-xs text-muted">
                            {org?.name} · {incident.opened}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-navy/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Regions</h2>
              <button type="button" onClick={() => onOpen("system")} className="text-xs text-cyan">
                System
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {data.regions.map((region) => (
                <li key={region.id} className="flex items-center justify-between gap-3 rounded-xl bg-midnight/40 px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{region.city}</span>
                    <span className="block text-[11px] text-muted">{region.latency}</span>
                  </span>
                  <Pill value={region.status}>{region.status}</Pill>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-4 rounded-2xl border border-line bg-navy/50 p-4 sm:p-5">
          <h2 className="text-sm font-medium">Recent audit</h2>
          <p className="mt-1 text-xs text-muted">Who did what. Secret values are not recorded.</p>
          <ul className="mt-3 divide-y divide-line">
            {data.audit.slice(0, 5).map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span>
                  <span className="text-soft">{event.actor}</span> {event.action.toLowerCase()} <span className="text-ink">{event.target}</span>
                </span>
                <span className="font-mono text-[11px] text-muted">{event.when}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Organizations({
  data,
  query,
  filter,
  selectedId,
  mobileDetail,
  onFilter,
  onSelect,
  onBack,
  onPlan,
  onSuspend,
  onRestore,
}: {
  data: AdminState;
  query: string;
  filter: string;
  selectedId: string | null;
  mobileDetail: boolean;
  onFilter: (value: string) => void;
  onSelect: (id: string) => void;
  onBack: () => void;
  onPlan: (id: string, planId: string) => void;
  onSuspend: (org: Organization) => void;
  onRestore: (org: Organization) => void;
}) {
  const filters = ["All", "Active", "Trial", "Suspended"];
  const rows = data.orgs.filter((org) => {
    const statusOk = filter === "All" || org.status === filter.toLowerCase();
    const plan = planById(org.planId);
    const region = regionById(data, org.regionId);
    return statusOk && hit(query, [org.name, org.owner, plan.name, region?.city, org.status]);
  });
  const selected = rows.find((org) => org.id === selectedId) ?? rows[0] ?? null;

  return (
    <Split
      mobileDetail={mobileDetail && !!selected}
      list={
        <ListFrame
          count={rows.length}
          noun="organization"
          hint="Sign-in, plan, and region"
          filters={filters}
          filter={filter}
          onFilter={onFilter}
        >
          {rows.length === 0 && <Empty>No organizations match this view.</Empty>}
          {rows.map((org) => {
            const active = org.id === selected?.id;
            const plan = planById(org.planId);
            const region = regionById(data, org.regionId);
            return (
              <li key={org.id}>
                <button
                  type="button"
                  onClick={() => onSelect(org.id)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${active ? "border-cyan/40 bg-cyan/10" : "border-transparent hover:bg-white/[0.04]"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{org.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {plan.name} · {region?.city}
                    </span>
                  </span>
                  <Pill value={org.status}>{org.status}</Pill>
                </button>
              </li>
            );
          })}
        </ListFrame>
      }
      detail={
        selected ? (
          <OrgDetail org={selected} data={data} onBack={onBack} onPlan={onPlan} onSuspend={() => onSuspend(selected)} onRestore={() => onRestore(selected)} />
        ) : (
          <Empty>Select an organization.</Empty>
        )
      }
    />
  );
}

function OrgDetail({
  org,
  data,
  onBack,
  onPlan,
  onSuspend,
  onRestore,
}: {
  org: Organization;
  data: AdminState;
  onBack: () => void;
  onPlan: (id: string, planId: string) => void;
  onSuspend: () => void;
  onRestore: () => void;
}) {
  const plan = planById(org.planId);
  const region = regionById(data, org.regionId);
  const people = accountsIn(data, org.id);
  const cap = plan.seatCap;
  const width = cap ? Math.min(100, Math.round((org.seats / cap) * 100)) : 100;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-8 sm:py-8">
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-cyan md:hidden">
        Back to organizations
      </button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{org.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {region?.name} · {region?.city} · {org.vaults} {org.vaults === 1 ? "vault" : "vaults"}
          </p>
        </div>
        <Pill value={org.status}>{org.status}</Pill>
      </div>
      {org.note && <p className="mt-4 text-sm leading-relaxed text-soft">{org.note}</p>}

      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        <Fact label="Owner" value={org.owner} />
        <Fact label="Created" value={org.created} />
        <Fact label="Region latency" value={region ? `${region.latency} · ${region.status}` : "—"} />
        <Fact label="Billed seats" value={cap ? `${org.seats} of ${cap}` : `${org.seats} · no cap`} />
      </dl>

      <div className="mt-4">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full ${cap && org.seats / cap > 0.85 ? "bg-warning" : "bg-cyan"}`} style={{ width: `${width}%` }} />
        </div>
      </div>

      <label className="mt-6 block text-xs text-muted">
        Plan
        <select
          value={org.planId}
          onChange={(event) => onPlan(org.id, event.target.value)}
          className="mt-1.5 h-10 w-full rounded-lg border border-line bg-midnight px-3 text-sm text-ink outline-none focus:border-cyan/50"
        >
          {PLANS.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name} · {entry.price}
              {entry.seatCap === null ? " · no seat cap" : ` · ${entry.seatCap} ${entry.seatCap === 1 ? "seat" : "seats"}`}
            </option>
          ))}
        </select>
      </label>

      <h3 className="mt-8 text-sm font-medium">People</h3>
      <ul className="mt-2 divide-y divide-line">
        {people.map((account) => (
          <li key={account.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block truncate">{account.name}</span>
              <span className="block truncate text-xs text-muted">
                {account.role} · {account.email}
              </span>
            </span>
            <Pill value={account.status}>{account.status}</Pill>
          </li>
        ))}
      </ul>
      {people.length < org.seats && (
        <p className="mt-2 text-xs text-muted">
          {org.seats - people.length} more billed {org.seats - people.length === 1 ? "seat is" : "seats are"} not listed here.
        </p>
      )}
      {cap !== null && org.seats > cap && (
        <p className="mt-2 text-xs text-warning">
          {plan.name} allows {cap} {cap === 1 ? "seat" : "seats"}. {org.seats} are billed, so new invites should wait.
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {org.status === "suspended" ? (
          <button type="button" onClick={onRestore} className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:brightness-110">
            Restore sign-in
          </button>
        ) : (
          <button type="button" onClick={onSuspend} className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            Suspend organization
          </button>
        )}
      </div>
    </div>
  );
}

function Accounts({
  data,
  query,
  filter,
  selectedId,
  mobileDetail,
  onFilter,
  onSelect,
  onBack,
  onOpenOrg,
  onOpenSessions,
  onLock,
  onUnlock,
}: {
  data: AdminState;
  query: string;
  filter: string;
  selectedId: string | null;
  mobileDetail: boolean;
  onFilter: (value: string) => void;
  onSelect: (id: string) => void;
  onBack: () => void;
  onOpenOrg: (id: string) => void;
  onOpenSessions: (name: string) => void;
  onLock: (account: Account) => void;
  onUnlock: (account: Account) => void;
}) {
  const filters = ["All", "Active", "Locked", "Invited"];
  const rows = data.accounts.filter((account) => {
    const org = orgById(data, account.orgId);
    const statusOk = filter === "All" || account.status === filter.toLowerCase();
    return statusOk && hit(query, [account.name, account.email, account.role, org?.name, account.status]);
  });
  const selected = rows.find((account) => account.id === selectedId) ?? rows[0] ?? null;

  return (
    <Split
      mobileDetail={mobileDetail && !!selected}
      list={
        <ListFrame count={rows.length} noun="account" hint="Sign-in status and role" filters={filters} filter={filter} onFilter={onFilter}>
          {rows.length === 0 && <Empty>No accounts match this view.</Empty>}
          {rows.map((account) => {
            const active = account.id === selected?.id;
            const org = orgById(data, account.orgId);
            return (
              <li key={account.id}>
                <button
                  type="button"
                  onClick={() => onSelect(account.id)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${active ? "border-cyan/40 bg-cyan/10" : "border-transparent hover:bg-white/[0.04]"}`}
                >
                  <Portrait name={account.name} className="h-9 w-9 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{account.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {org?.name} · {account.role}
                    </span>
                  </span>
                  <Pill value={account.status}>{account.status}</Pill>
                </button>
              </li>
            );
          })}
        </ListFrame>
      }
      detail={
        selected ? (
          <AccountDetail
            account={selected}
            data={data}
            onBack={onBack}
            onOpenOrg={() => onOpenOrg(selected.orgId)}
            onOpenSessions={() => onOpenSessions(selected.name)}
            onLock={() => onLock(selected)}
            onUnlock={() => onUnlock(selected)}
          />
        ) : (
          <Empty>Select an account.</Empty>
        )
      }
    />
  );
}

function AccountDetail({
  account,
  data,
  onBack,
  onOpenOrg,
  onOpenSessions,
  onLock,
  onUnlock,
}: {
  account: Account;
  data: AdminState;
  onBack: () => void;
  onOpenOrg: () => void;
  onOpenSessions: () => void;
  onLock: () => void;
  onUnlock: () => void;
}) {
  const org = orgById(data, account.orgId);
  const sessions = data.sessions.filter((session) => session.accountId === account.id && !session.revoked && !session.console);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-8 sm:py-8">
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-cyan md:hidden">
        Back to accounts
      </button>
      <div className="flex items-start gap-4">
        <Portrait name={account.name} className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">{account.name}</h2>
            <Pill value={account.status}>{account.status}</Pill>
          </div>
          <p className="mt-1 truncate text-sm text-muted">{account.email}</p>
        </div>
      </div>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        <Fact label="Organization" value={org?.name ?? "—"} />
        <Fact label="Role" value={account.role} />
        <Fact label="Second factor" value={account.mfa ? "On" : "Off"} />
        <Fact label="Last seen" value={account.lastSeen} />
      </dl>

      <p className="mt-6 text-sm leading-relaxed text-muted">
        {sessions.length === 0 ? "No open vault session." : `${sessions.length} open vault ${sessions.length === 1 ? "session" : "sessions"} on ${sessions.map((session) => session.device).join(", ")}.`}
        {account.status === "locked" && sessions.length > 0 ? " The account is locked, and a session is still open." : ""}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {account.status === "invited" ? (
          <p className="text-sm text-muted">This invite has not been accepted.</p>
        ) : account.status === "locked" ? (
          <button type="button" onClick={onUnlock} className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:brightness-110">
            Unlock account
          </button>
        ) : (
          <button type="button" onClick={onLock} className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            Lock account
          </button>
        )}
        <button type="button" onClick={onOpenSessions} className="rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">
          Sessions
        </button>
        {org && (
          <button type="button" onClick={onOpenOrg} className="rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">
            {org.name}
          </button>
        )}
      </div>
    </div>
  );
}

function Sessions({
  data,
  query,
  filter,
  onFilter,
  onRevoke,
}: {
  data: AdminState;
  query: string;
  filter: string;
  onFilter: (value: string) => void;
  onRevoke: (id: string) => void;
}) {
  const filters = ["Live", "Revoked", "All"];
  const activeFilter = filters.includes(filter) ? filter : "Live";
  const rows = data.sessions.filter((session) => {
    const account = accountById(data, session.accountId);
    const org = account ? orgById(data, account.orgId) : null;
    const vaultOpen = !session.revoked && !session.console;
    const statusOk = activeFilter === "All" || (activeFilter === "Live" ? vaultOpen : session.revoked);
    return statusOk && hit(query, [account?.name, account?.email, org?.name, session.device, session.place]);
  });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-8">
        <ListMeta count={rows.length} noun="session" hint="End a vault unlock without opening it" filters={filters} filter={activeFilter} onFilter={onFilter} />
        {rows.length === 0 ? (
          <Empty>No sessions match this view.</Empty>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-navy/40">
            {rows.map((session) => {
              const account = accountById(data, session.accountId);
              const org = account ? orgById(data, account.orgId) : null;
              return (
                <li key={session.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{account?.name ?? "Unknown account"}</p>
                    <p className="truncate text-xs text-muted">
                      {org?.name} · {session.device}
                    </p>
                  </div>
                  <p className="text-xs text-muted sm:w-36">
                    {session.place}
                    <span className="mt-0.5 block font-mono text-[11px]">{session.started}</span>
                  </p>
                  <div className="flex items-center gap-2 sm:w-40 sm:justify-end">
                    {session.console ? (
                      <span className="text-xs text-muted">This console</span>
                    ) : session.revoked ? (
                      <Pill value="revoked">revoked</Pill>
                    ) : (
                      <button type="button" onClick={() => onRevoke(session.id)} className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs text-danger">
                        Revoke
                      </button>
                    )}
                    {account?.status === "locked" && !session.revoked && !session.console && <Pill value="locked">locked</Pill>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Security({
  data,
  query,
  filter,
  onFilter,
  onOpenOrg,
  onAcknowledge,
  onResolve,
  onReopen,
}: {
  data: AdminState;
  query: string;
  filter: string;
  onFilter: (value: string) => void;
  onOpenOrg: (id: string) => void;
  onAcknowledge: (incident: Incident) => void;
  onResolve: (incident: Incident) => void;
  onReopen: (incident: Incident) => void;
}) {
  const filters = ["Open", "Acknowledged", "Resolved", "All"];
  const activeFilter = filters.includes(filter) ? filter : "Open";
  const rows = data.incidents.filter((incident) => {
    const org = orgById(data, incident.orgId);
    const statusOk = activeFilter === "All" || incident.status === activeFilter.toLowerCase();
    return statusOk && hit(query, [incident.title, incident.detail, incident.severity, org?.name, incident.status]);
  });
  const audit = data.audit.filter((event) => hit(query, [event.actor, event.action, event.target]));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-8 sm:py-6">
        <ListMeta count={rows.length} noun="incident" hint="Counts and context only — never a secret" filters={filters} filter={activeFilter} onFilter={onFilter} />
        {rows.length === 0 ? (
          <Empty>No incidents match this view.</Empty>
        ) : (
          <ul className="mt-3 space-y-3">
            {rows.map((incident) => {
              const org = orgById(data, incident.orgId);
              return (
                <li key={incident.id} className="rounded-2xl border border-line bg-navy/50 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill value={incident.severity}>{incident.severity}</Pill>
                    <Pill value={incident.status}>{incident.status}</Pill>
                    <span className="font-mono text-[11px] text-muted">{incident.opened}</span>
                  </div>
                  <h2 className="mt-3 text-base font-medium">{incident.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{incident.detail}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {org && (
                      <button type="button" onClick={() => onOpenOrg(org.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                        {org.name}
                      </button>
                    )}
                    {incident.status === "open" && (
                      <button type="button" onClick={() => onAcknowledge(incident)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                        Acknowledge
                      </button>
                    )}
                    {incident.status !== "resolved" && (
                      <button type="button" onClick={() => onResolve(incident)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:brightness-110">
                        Resolve
                      </button>
                    )}
                    {incident.status === "resolved" && (
                      <button type="button" onClick={() => onReopen(incident)} className="rounded-lg border border-line px-3 py-1.5 text-xs text-soft hover:text-ink">
                        Reopen
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <section className="mt-8">
          <h2 className="text-sm font-medium">Audit</h2>
          <p className="mt-1 text-xs text-muted">Operator and member actions. The trail does not store passwords, keys, or note text.</p>
          <ul className="mt-3 divide-y divide-line">
            {audit.length === 0 && <li className="py-6 text-sm text-muted">No audit lines match this search.</li>}
            {audit.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span>
                  <span className="text-soft">{event.actor}</span> {event.action.toLowerCase()} <span>{event.target}</span>
                </span>
                <span className="font-mono text-[11px] text-muted">{event.when}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Plans({ data, onOpenOrg }: { data: AdminState; onOpenOrg: (id: string) => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <p className="text-sm text-muted">Assign a plan from the organization. Seat caps are enforced at invite time.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {PLANS.map((plan) => {
            const orgs = data.orgs.filter((org) => org.planId === plan.id);
            return (
              <section key={plan.id} className="vx-plate rounded-2xl border border-line bg-navy/60 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight">{plan.name}</h2>
                  <p className="font-mono text-sm text-cyan">{plan.price}</p>
                </div>
                <p className="mt-2 text-sm text-muted">{plan.summary}</p>
                <ul className="mt-3 space-y-1 text-sm text-soft">
                  {plan.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                  <li>{plan.seatCap === null ? "No seat cap" : `${plan.seatCap} ${plan.seatCap === 1 ? "seat" : "seats"}`}</li>
                </ul>
                <h3 className="mt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">{orgs.length === 1 ? "1 organization" : `${orgs.length} organizations`}</h3>
                <ul className="mt-2">
                  {orgs.map((org) => (
                    <li key={org.id}>
                      <button type="button" onClick={() => onOpenOrg(org.id)} className="flex w-full items-center justify-between gap-3 py-1.5 text-left text-sm hover:text-cyan">
                        <span className="truncate">{org.name}</span>
                        <Pill value={org.status}>{org.status}</Pill>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function System({
  data,
  onFlag,
  onMaintenance,
  onRegion,
}: {
  data: AdminState;
  onFlag: (id: string, enabled: boolean) => void;
  onMaintenance: (armed: boolean) => void;
  onRegion: (id: string, status: RegionStatus) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:px-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-navy/50 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium">Maintenance</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">{`${data.maintenance.window}. ${data.maintenance.message}`}</p>
            </div>
            <button
              type="button"
              aria-pressed={data.maintenance.armed}
              onClick={() => onMaintenance(!data.maintenance.armed)}
              className={`rounded-lg px-3 py-2 text-sm ${data.maintenance.armed ? "border border-warning/40 bg-warning/10 text-warning" : "bg-primary font-medium text-white hover:brightness-110"}`}
            >
              {data.maintenance.armed ? "Clear maintenance" : "Arm maintenance"}
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-navy/50 p-5">
          <h2 className="text-sm font-medium">Regions</h2>
          <p className="mt-1 text-xs text-muted">Each region stores ciphertext for the organizations pinned to it.</p>
          <ul className="mt-4 space-y-3">
            {data.regions.map((region) => (
              <li key={region.id} className="rounded-xl border border-line bg-midnight/40 px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {region.name}
                      <span className="text-muted"> · {region.city}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {region.stores} · {region.latency}
                    </p>
                  </div>
                  <Pill value={region.status}>{region.status}</Pill>
                </div>
                <div className="mt-3">
                  {region.status === "draining" ? (
                    <button type="button" onClick={() => onRegion(region.id, "healthy")} className="text-xs text-cyan">
                      Mark {region.name} healthy
                    </button>
                  ) : (
                    <button type="button" onClick={() => onRegion(region.id, "draining")} className="text-xs text-cyan">
                      Drain {region.name}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-line bg-navy/50 p-5">
          <h2 className="text-sm font-medium">Flags</h2>
          <p className="mt-1 text-xs text-muted">Platform switches. They do not change records already stored.</p>
          <ul className="mt-4 space-y-3">
            {data.flags.map((flag) => (
              <li key={flag.id} className="flex items-start justify-between gap-4 rounded-xl border border-line bg-midnight/40 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{flag.name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{flag.detail}</p>
                </div>
                <button
                  type="button"
                  aria-pressed={flag.enabled}
                  aria-label={`${flag.name}, ${flag.enabled ? "on" : "off"}`}
                  onClick={() => onFlag(flag.id, !flag.enabled)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs ${flag.enabled ? "bg-cyan/15 text-cyan" : "bg-white/5 text-muted"}`}
                >
                  {flag.enabled ? "On" : "Off"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Split({ list, detail, mobileDetail }: { list: ReactNode; detail: ReactNode; mobileDetail: boolean }) {
  return (
    <div className="flex min-h-0 flex-1">
      <section className={`min-h-0 w-full flex-col border-line md:flex md:w-[22rem] md:shrink-0 md:border-r lg:w-96 ${mobileDetail ? "hidden md:flex" : "flex"}`}>{list}</section>
      <section className={`min-h-0 min-w-0 flex-1 flex-col overflow-y-auto ${mobileDetail ? "flex" : "hidden md:flex"}`}>{detail}</section>
    </div>
  );
}

function ListFrame({
  count,
  noun,
  hint,
  filters,
  filter,
  onFilter,
  children,
}: {
  count: number;
  noun: string;
  hint: string;
  filters: string[];
  filter: string;
  onFilter: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <>
      <ListMeta count={count} noun={noun} hint={hint} filters={filters} filter={filter} onFilter={onFilter} />
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4" role="list">
        {children}
      </ul>
    </>
  );
}

function ListMeta({
  count,
  noun,
  hint,
  filters,
  filter,
  onFilter,
}: {
  count: number;
  noun: string;
  hint: string;
  filters: string[];
  filter: string;
  onFilter: (value: string) => void;
}) {
  return (
    <div className="px-4 py-3 sm:px-5">
      <p className="text-xs text-muted">
        <span className="text-soft">{count}</span> {count === 1 ? noun : `${noun}s`}
        <span className="hidden sm:inline"> · {hint}</span>
      </p>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => onFilter(name)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs ${filter === name ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line text-muted hover:text-ink"}`}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-midnight/40 px-3 py-2.5">
      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</dt>
      <dd className="mt-1 truncate text-sm">{value}</dd>
    </div>
  );
}

function Pill({ value, children }: { value: string; children: ReactNode }) {
  return <span className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${PILL[value] ?? PILL.low}`}>{children}</span>;
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-3 py-10 text-center text-sm text-muted">{children}</p>;
}

function Confirm({ pending, onCancel }: { pending: Pending; onCancel: () => void }) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center px-4">
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Dismiss" onClick={onCancel} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative w-full max-w-md rounded-2xl border border-line bg-navy p-5 shadow-[0_24px_80px_rgb(0_0_0/0.45)]">
        <h2 id={titleId} className="text-lg font-semibold tracking-tight">
          {pending.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{pending.body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="rounded-lg border border-line px-3 py-2 text-sm text-soft hover:text-ink">
            Cancel
          </button>
          <button
            type="button"
            onClick={pending.run}
            className={`rounded-lg px-3 py-2 text-sm font-medium text-white ${pending.danger ? "bg-danger hover:bg-red-500" : "bg-primary hover:brightness-110"}`}
          >
            {pending.label}
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionIcon({ id }: { id: SectionId }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;
  if (id === "overview") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="5" height="5" rx="1" />
        <rect x="9" y="2" width="5" height="5" rx="1" />
        <rect x="2" y="9" width="5" height="5" rx="1" />
        <rect x="9" y="9" width="5" height="5" rx="1" />
      </svg>
    );
  }
  if (id === "organizations") {
    return (
      <svg {...common}>
        <path d="M3 13.5V4.5L8 2.5l5 2v9" strokeLinejoin="round" />
        <path d="M6.5 13.5V8.5h3v5" />
      </svg>
    );
  }
  if (id === "accounts") {
    return (
      <svg {...common}>
        <circle cx="8" cy="5.5" r="2.2" />
        <path d="M3.5 13c.6-2.2 2.3-3.2 4.5-3.2s3.9 1 4.5 3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "sessions") {
    return (
      <svg {...common}>
        <rect x="2" y="3" width="12" height="8" rx="1.4" />
        <path d="M6 13.2h4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "security") {
    return (
      <svg {...common}>
        <path d="M8 1.8 3 3.8v4.1c0 3.2 2.1 5.4 5 6.3 2.9-.9 5-3.1 5-6.3V3.8L8 1.8Z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "plans" || id === "billing") {
    return (
      <svg {...common}>
        <rect x="2.5" y="3" width="11" height="10" rx="1.4" />
        <path d="M2.5 6.5h11" />
      </svg>
    );
  }
  if (id === "support") {
    return (
      <svg {...common}>
        <path d="M3 12.5V8.5A5 5 0 0 1 13 8.5v4" strokeLinecap="round" />
        <path d="M3 9.5h2v4H3zM11 9.5h2v4h-2z" />
      </svg>
    );
  }
  if (id === "requests") {
    return (
      <svg {...common}>
        <path d="M4 2.5h5l3 3V13.5H4z" strokeLinejoin="round" />
        <path d="M9 2.5V6h3" />
      </svg>
    );
  }
  if (id === "operators") {
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="2" />
        <circle cx="11" cy="7" r="1.5" />
        <path d="M2.5 13c.5-2 2-3 3.5-3s3 1 3.5 3M10 10.2c.8-.3 1.7-.2 2.4.4.6.6.8 1.4.7 2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "jobs") {
    return (
      <svg {...common}>
        <path d="M3 8h4l1.5-3 2 6L12 8h1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "notices") {
    return (
      <svg {...common}>
        <path d="M4 3.5h8v7H7l-3 2.5z" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="2" />
      <path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" strokeLinecap="round" />
    </svg>
  );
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
function LockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" strokeLinecap="round" />
    </svg>
  );
}
function VaultIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <circle cx="8" cy="8" r="1.6" />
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
