/** Platform records for the operator console. Fictional organizations — no vault contents. */

export type OrgStatus = "active" | "trial" | "suspended";
export type AccountStatus = "active" | "locked" | "invited";
export type AccountRole = "Owner" | "Administrator" | "Editor" | "Viewer";
export type IncidentStatus = "open" | "acknowledged" | "resolved";
export type Severity = "critical" | "high" | "medium" | "low";
export type RegionStatus = "healthy" | "degraded" | "draining";

export type Organization = {
  id: string;
  name: string;
  planId: string;
  regionId: string;
  status: OrgStatus;
  /** Billed seats in use. Invited people are not counted. */
  seats: number;
  vaults: number;
  owner: string;
  created: string;
  note?: string;
};

export type Account = {
  id: string;
  name: string;
  email: string;
  orgId: string;
  role: AccountRole;
  status: AccountStatus;
  mfa: boolean;
  lastSeen: string;
};

export type LiveSession = {
  id: string;
  accountId: string;
  device: string;
  place: string;
  started: string;
  /** The operator console itself. Ended from Lock, not from Revoke. */
  console?: boolean;
  revoked: boolean;
};

export type Incident = {
  id: string;
  severity: Severity;
  title: string;
  orgId: string;
  status: IncidentStatus;
  opened: string;
  detail: string;
};

export type AuditEvent = {
  id: string;
  when: string;
  actor: string;
  action: string;
  target: string;
};

export type Plan = {
  id: string;
  name: string;
  price: string;
  seatCap: number | null;
  summary: string;
  points: string[];
};

export type Region = {
  id: string;
  name: string;
  city: string;
  status: RegionStatus;
  stores: string;
  latency: string;
};

export type Flag = {
  id: string;
  name: string;
  detail: string;
  enabled: boolean;
};

export type Maintenance = {
  armed: boolean;
  window: string;
  message: string;
};

export type Subscription = {
  orgId: string;
  renewal: string;
  interval: "Monthly" | "Yearly";
  cancelAtEnd: boolean;
  brand: string;
  last4: string;
  exp: string;
  email: string;
  storage: string;
  /** What this organization is billed each month, in dollars. */
  monthly: number;
};

export type InvoiceStatus = "paid" | "due" | "failed" | "refunded";

export type Invoice = {
  id: string;
  orgId: string;
  number: string;
  amount: string;
  cents: number;
  status: InvoiceStatus;
  issued: string;
};

export type TicketStatus = "open" | "waiting" | "resolved";

export type Ticket = {
  id: string;
  orgId: string;
  from: string;
  subject: string;
  body: string;
  status: TicketStatus;
  opened: string;
  reply?: string;
};

export type OperatorRole = "Owner" | "Operator" | "Billing" | "Support";

export type Operator = {
  id: string;
  name: string;
  email: string;
  role: OperatorRole;
  status: "active" | "disabled";
  /** The person using this preview. Cannot be disabled from the console. */
  self?: boolean;
};

export type JobStatus = "running" | "ok" | "failed";

export type Job = {
  id: string;
  name: string;
  regionId: string;
  status: JobStatus;
  detail: string;
  when: string;
};

export type Notice = {
  id: string;
  title: string;
  body: string;
  audience: string;
  status: "draft" | "published";
};

export type DataRequest = {
  id: string;
  orgId: string;
  kind: "export" | "deletion";
  from: string;
  status: "pending" | "approved" | "declined";
  opened: string;
  detail: string;
};

export type AdminState = {
  orgs: Organization[];
  accounts: Account[];
  sessions: LiveSession[];
  incidents: Incident[];
  audit: AuditEvent[];
  regions: Region[];
  flags: Flag[];
  maintenance: Maintenance;
  subscriptions: Subscription[];
  invoices: Invoice[];
  tickets: Ticket[];
  operators: Operator[];
  jobs: Job[];
  notices: Notice[];
  requests: DataRequest[];
};

export const PLANS: Plan[] = [
  {
    id: "personal",
    name: "Personal",
    price: "$0",
    seatCap: 1,
    summary: "One person, one vault.",
    points: ["Personal vault", "Recovery kit", "Device list"],
  },
  {
    id: "team",
    name: "Team",
    price: "$8 / seat",
    seatCap: 10,
    summary: "A shared vault for a small group.",
    points: ["Shared vault", "Roles through Viewer", "Expiring shares"],
  },
  {
    id: "business",
    name: "Business",
    price: "$14 / seat",
    seatCap: 50,
    summary: "Organization vaults with an administrator.",
    points: ["Multiple vaults", "Administrator role", "Session controls"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    seatCap: null,
    summary: "A regional deployment with a seat agreement.",
    points: ["Region pin", "Named support"],
  },
];

const SEED: AdminState = {
  orgs: [
    {
      id: "northwind",
      name: "Northwind Studio",
      planId: "business",
      regionId: "eu-central",
      status: "active",
      seats: 4,
      vaults: 3,
      owner: "sam@northwind.example",
      created: "4 Mar 2024",
      note: "Design and engineering studio in Lagos.",
    },
    {
      id: "harbor",
      name: "Harbor & Co",
      planId: "team",
      regionId: "us-east",
      status: "active",
      seats: 6,
      vaults: 1,
      owner: "maya@harbor.example",
      created: "18 Nov 2025",
    },
    {
      id: "lumen",
      name: "Lumen Clinic",
      planId: "enterprise",
      regionId: "eu-west",
      status: "active",
      seats: 18,
      vaults: 4,
      owner: "a.osei@lumen.example",
      created: "2 Jun 2025",
      note: "Pinned to Dublin. Seat agreement is open.",
    },
    {
      id: "fieldnote",
      name: "Fieldnote Studio",
      planId: "personal",
      regionId: "us-west",
      status: "trial",
      seats: 1,
      vaults: 1,
      owner: "ines@fieldnote.example",
      created: "15 Nov 2026",
      note: "Trial ends in 9 days.",
    },
    {
      id: "kepler",
      name: "Kepler Labs",
      planId: "team",
      regionId: "ap-southeast",
      status: "suspended",
      seats: 5,
      vaults: 2,
      owner: "r.okada@kepler.example",
      created: "9 Jan 2026",
      note: "Suspended after the billing grace window.",
    },
    {
      id: "aster",
      name: "Aster Postal",
      planId: "business",
      regionId: "eu-central",
      status: "active",
      seats: 11,
      vaults: 2,
      owner: "lars@aster.example",
      created: "27 Aug 2025",
    },
  ],
  accounts: [
    { id: "sam", name: "Sam Fine", email: "sam@northwind.example", orgId: "northwind", role: "Owner", status: "active", mfa: true, lastSeen: "Just now" },
    { id: "alex", name: "Alex Rivera", email: "alex@northwind.studio", orgId: "northwind", role: "Administrator", status: "active", mfa: true, lastSeen: "Today · 09:14" },
    { id: "jordan", name: "Jordan Lee", email: "jordan@northwind.studio", orgId: "northwind", role: "Editor", status: "active", mfa: true, lastSeen: "Yesterday" },
    { id: "sam-o", name: "Sam Okonkwo", email: "sam.okonkwo@northwind.studio", orgId: "northwind", role: "Viewer", status: "active", mfa: false, lastSeen: "3 days ago" },
    { id: "maya", name: "Maya Chen", email: "maya@harbor.example", orgId: "harbor", role: "Owner", status: "active", mfa: true, lastSeen: "12 min ago" },
    { id: "chris", name: "Chris Adeyemi", email: "chris@harbor.example", orgId: "harbor", role: "Administrator", status: "active", mfa: true, lastSeen: "Today · 08:02" },
    { id: "priya", name: "Priya Shah", email: "priya@harbor.example", orgId: "harbor", role: "Editor", status: "active", mfa: false, lastSeen: "Today · 07:41" },
    { id: "noah", name: "Noah Berg", email: "noah@harbor.example", orgId: "harbor", role: "Editor", status: "locked", mfa: true, lastSeen: "Today · 07:11" },
    { id: "rita", name: "Rita Nkosi", email: "rita@harbor.example", orgId: "harbor", role: "Viewer", status: "invited", mfa: false, lastSeen: "Invite sent" },
    { id: "ama", name: "Ama Osei", email: "a.osei@lumen.example", orgId: "lumen", role: "Owner", status: "active", mfa: true, lastSeen: "34 min ago" },
    { id: "helen", name: "Helen Ward", email: "h.ward@lumen.example", orgId: "lumen", role: "Administrator", status: "active", mfa: true, lastSeen: "1 hour ago" },
    { id: "ines", name: "Ines Navarro", email: "ines@fieldnote.example", orgId: "fieldnote", role: "Owner", status: "active", mfa: true, lastSeen: "Yesterday" },
    { id: "ren", name: "Ren Okada", email: "r.okada@kepler.example", orgId: "kepler", role: "Owner", status: "active", mfa: true, lastSeen: "6 days ago" },
    { id: "lars", name: "Lars Meier", email: "lars@aster.example", orgId: "aster", role: "Owner", status: "active", mfa: true, lastSeen: "Today · 11:20" },
    { id: "sofie", name: "Sofie Berg", email: "sofie@aster.example", orgId: "aster", role: "Administrator", status: "active", mfa: true, lastSeen: "Today · 10:02" },
  ],
  sessions: [
    { id: "s-console", accountId: "sam", device: "This browser · console", place: "Lagos", started: "Just now", console: true, revoked: false },
    { id: "s-alex", accountId: "alex", device: "Mac · Safari", place: "Berlin", started: "Today · 09:14", revoked: false },
    { id: "s-jordan", accountId: "jordan", device: "iPhone · SecureVault", place: "Berlin", started: "Yesterday", revoked: false },
    { id: "s-maya", accountId: "maya", device: "Windows · Chrome", place: "Boston", started: "12 min ago", revoked: false },
    { id: "s-priya", accountId: "priya", device: "Pixel · Chrome", place: "Boston", started: "Today · 07:40", revoked: false },
    { id: "s-noah", accountId: "noah", device: "Linux · Firefox", place: "Unknown network", started: "Today · 07:11", revoked: false },
    { id: "s-ama", accountId: "ama", device: "Mac · SecureVault", place: "Dublin", started: "34 min ago", revoked: false },
    { id: "s-helen", accountId: "helen", device: "iPad · Safari", place: "Dublin", started: "1 hour ago", revoked: false },
    { id: "s-lars", accountId: "lars", device: "Mac · Chrome", place: "Munich", started: "Today · 11:20", revoked: false },
  ],
  incidents: [
    {
      id: "i-harbor",
      severity: "critical",
      title: "Unlock failures above the baseline",
      orgId: "harbor",
      status: "open",
      opened: "38 min ago",
      detail: "48 failed unlocks in an hour from one network. The log stores the count and the network, not the password.",
    },
    {
      id: "i-lumen",
      severity: "high",
      title: "Unfamiliar device cluster",
      orgId: "lumen",
      status: "open",
      opened: "2 hours ago",
      detail: "Six new devices enrolled in twenty minutes. Owners were notified. No vault record was opened by the service.",
    },
    {
      id: "i-field",
      severity: "medium",
      title: "Recovery kit downloaded",
      orgId: "fieldnote",
      status: "acknowledged",
      opened: "Yesterday",
      detail: "The owner downloaded a recovery kit from a browser they had not used before.",
    },
    {
      id: "i-kepler",
      severity: "low",
      title: "Billing past due",
      orgId: "kepler",
      status: "resolved",
      opened: "6 days ago",
      detail: "The grace window closed. The organization was suspended. Ciphertext remains in Singapore.",
    },
  ],
  audit: [
    { id: "a1", when: "38 min ago", actor: "Service", action: "Opened incident", target: "Harbor & Co · unlock failures" },
    { id: "a2", when: "2 hours ago", actor: "Service", action: "Opened incident", target: "Lumen Clinic · new devices" },
    { id: "a3", when: "Yesterday", actor: "Ines Navarro", action: "Downloaded recovery kit", target: "Fieldnote Studio" },
    { id: "a4", when: "3 days ago", actor: "Platform", action: "Changed plan", target: "Aster Postal → Business" },
    { id: "a5", when: "6 days ago", actor: "Platform", action: "Suspended organization", target: "Kepler Labs" },
    { id: "a6", when: "6 days ago", actor: "Chris Adeyemi", action: "Locked account", target: "Noah Berg" },
  ],
  regions: [
    { id: "eu-central", name: "EU Central", city: "Frankfurt", status: "healthy", stores: "1,104 ciphertext stores", latency: "18 ms" },
    { id: "eu-west", name: "EU West", city: "Dublin", status: "healthy", stores: "640 ciphertext stores", latency: "22 ms" },
    { id: "us-east", name: "US East", city: "Virginia", status: "healthy", stores: "880 ciphertext stores", latency: "31 ms" },
    { id: "us-west", name: "US West", city: "Oregon", status: "healthy", stores: "410 ciphertext stores", latency: "44 ms" },
    { id: "ap-southeast", name: "Asia Pacific", city: "Singapore", status: "degraded", stores: "190 ciphertext stores", latency: "240 ms" },
  ],
  flags: [
    { id: "signups", name: "New organizations", detail: "Allow a new organization to be created from Get started.", enabled: true },
    { id: "invites", name: "Shared-vault invites", detail: "Allow owners to invite people into a shared vault.", enabled: true },
    { id: "recovery", name: "Recovery kit download", detail: "Allow an owner to download a recovery kit on a new device.", enabled: true },
    { id: "stepup", name: "Step-up on a new device", detail: "Require a second check before a vault unlocks on a device the account has not used.", enabled: true },
  ],
  maintenance: {
    armed: false,
    window: "Tue 02:00–02:30 UTC",
    message: "Sign-in stays open. Sync pauses until the window ends.",
  },
  subscriptions: [
    { orgId: "northwind", renewal: "4 Dec 2026", interval: "Monthly", cancelAtEnd: false, brand: "Visa", last4: "6467", exp: "08/28", email: "billing@northwind.studio", storage: "840 MB ciphertext", monthly: 56 },
    { orgId: "harbor", renewal: "18 Dec 2026", interval: "Monthly", cancelAtEnd: false, brand: "Mastercard", last4: "4444", exp: "11/27", email: "maya@harbor.example", storage: "210 MB ciphertext", monthly: 48 },
    { orgId: "lumen", renewal: "2 Dec 2026", interval: "Yearly", cancelAtEnd: false, brand: "Visa", last4: "1881", exp: "04/29", email: "finance@lumen.example", storage: "6.4 GB ciphertext", monthly: 2400 },
    { orgId: "fieldnote", renewal: "24 Nov 2026", interval: "Monthly", cancelAtEnd: false, brand: "Visa", last4: "0005", exp: "01/28", email: "ines@fieldnote.example", storage: "40 MB ciphertext", monthly: 0 },
    { orgId: "kepler", renewal: "Paused", interval: "Monthly", cancelAtEnd: true, brand: "Mastercard", last4: "5100", exp: "09/26", email: "r.okada@kepler.example", storage: "1.1 GB ciphertext", monthly: 0 },
    { orgId: "aster", renewal: "27 Nov 2026", interval: "Monthly", cancelAtEnd: false, brand: "Visa", last4: "7373", exp: "06/29", email: "billing@aster.example", storage: "2.2 GB ciphertext", monthly: 154 },
  ],
  invoices: [
    { id: "inv-nw", orgId: "northwind", number: "INV-1042", amount: "$56.00", cents: 5600, status: "paid", issued: "4 Nov 2026" },
    { id: "inv-harbor", orgId: "harbor", number: "INV-1048", amount: "$48.00", cents: 4800, status: "failed", issued: "18 Nov 2026" },
    { id: "inv-aster", orgId: "aster", number: "INV-1051", amount: "$154.00", cents: 15400, status: "due", issued: "20 Nov 2026" },
    { id: "inv-lumen", orgId: "lumen", number: "INV-0990", amount: "$28,800.00", cents: 2880000, status: "paid", issued: "2 Jun 2026" },
    { id: "inv-kepler", orgId: "kepler", number: "INV-0988", amount: "$40.00", cents: 4000, status: "failed", issued: "9 Nov 2026" },
  ],
  tickets: [
    { id: "t-harbor", orgId: "harbor", from: "Maya Chen", subject: "Card was declined", body: "The November invoice failed. The card on file should still be good.", status: "open", opened: "Today · 08:40" },
    { id: "t-lumen", orgId: "lumen", from: "Ama Osei", subject: "New devices this morning", body: "Six phones enrolled at once. We want to know if the service saw anything else.", status: "waiting", opened: "2 hours ago", reply: "Asked the owner to confirm the devices. No vault record was opened." },
    { id: "t-field", orgId: "fieldnote", from: "Ines Navarro", subject: "What the trial keeps", body: "If I stay on Personal, do the notes I already saved remain?", status: "resolved", opened: "Yesterday", reply: "Yes. Personal keeps the vault. Shared invites close." },
  ],
  operators: [
    { id: "op-nia", name: "Nia Cole", email: "console@securevault.example", role: "Owner", status: "active", self: true },
    { id: "op-evan", name: "Evan Brooks", email: "evan@securevault.example", role: "Billing", status: "active" },
    { id: "op-lina", name: "Lina Costa", email: "lina@securevault.example", role: "Support", status: "disabled" },
  ],
  jobs: [
    { id: "j-fra", name: "Sync", regionId: "eu-central", status: "ok", detail: "Last pass wrote 1,104 ciphertext stores.", when: "4 min ago" },
    { id: "j-dub", name: "Key wrap", regionId: "eu-west", status: "running", detail: "Wrapping new device keys. Values stay on the device.", when: "Just now" },
    { id: "j-va", name: "Index", regionId: "us-east", status: "ok", detail: "Search metadata refreshed. No secret fields.", when: "18 min ago" },
    { id: "j-sg", name: "Backup", regionId: "ap-southeast", status: "failed", detail: "The Singapore pass timed out. Ciphertext already stored was not changed.", when: "1 hour ago" },
  ],
  notices: [
    { id: "n-maint", title: "Sync pause on Tuesday", body: "Sign-in stays open. Sync pauses 02:00–02:30 UTC.", audience: "Every organization", status: "published" },
    { id: "n-step", title: "Step-up on a new device", body: "A vault on a new device will ask for a second check.", audience: "Business and Enterprise", status: "draft" },
  ],
  requests: [
    { id: "r-field", orgId: "fieldnote", kind: "export", from: "Ines Navarro", status: "pending", opened: "Today · 11:05", detail: "A ciphertext export of the personal vault. The service cannot read it." },
    { id: "r-kepler", orgId: "kepler", kind: "deletion", from: "Ren Okada", status: "pending", opened: "Yesterday", detail: "Delete the organization record after the ciphertext export window. Contents are not shown here." },
    { id: "r-aster", orgId: "aster", kind: "export", from: "Lars Meier", status: "approved", opened: "12 Nov 2026", detail: "Approved. The bundle is sealed for the owner." },
  ],
};

const KEY = "sv-admin-console-v3";

export function seedAdmin(): AdminState {
  return structuredClone(SEED);
}

export function loadAdmin(): AdminState {
  if (typeof sessionStorage === "undefined") return seedAdmin();
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return seedAdmin();
    const data = JSON.parse(raw) as Partial<AdminState>;
    if (!Array.isArray(data.orgs) || !Array.isArray(data.accounts) || !Array.isArray(data.sessions)) return seedAdmin();
    if (!Array.isArray(data.incidents) || !Array.isArray(data.audit) || !Array.isArray(data.regions) || !Array.isArray(data.flags)) return seedAdmin();
    if (!data.maintenance || typeof data.maintenance.armed !== "boolean") return seedAdmin();
    if (!Array.isArray(data.subscriptions) || !Array.isArray(data.invoices) || !Array.isArray(data.tickets)) return seedAdmin();
    if (!Array.isArray(data.operators) || !Array.isArray(data.jobs) || !Array.isArray(data.notices) || !Array.isArray(data.requests)) return seedAdmin();
    return data as AdminState;
  } catch {
    return seedAdmin();
  }
}

export function saveAdmin(state: AdminState) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
}

export function planById(id: string) {
  return PLANS.find((plan) => plan.id === id) ?? PLANS[0];
}

export function orgById(state: AdminState, id: string) {
  return state.orgs.find((org) => org.id === id) ?? null;
}

export function accountById(state: AdminState, id: string) {
  return state.accounts.find((account) => account.id === id) ?? null;
}

export function regionById(state: AdminState, id: string) {
  return state.regions.find((region) => region.id === id) ?? null;
}

export function accountsIn(state: AdminState, orgId: string) {
  return state.accounts.filter((account) => account.orgId === orgId);
}

function withAudit(state: AdminState, actor: string, action: string, target: string): AdminState {
  const event: AuditEvent = {
    id: `audit-${Date.now()}`,
    when: "Just now",
    actor,
    action,
    target,
  };
  return { ...state, audit: [event, ...state.audit].slice(0, 40) };
}

function endSessions(state: AdminState, accountIds: Set<string>): AdminState {
  return {
    ...state,
    sessions: state.sessions.map((session) =>
      session.console || !accountIds.has(session.accountId) ? session : { ...session, revoked: true },
    ),
  };
}

export function suspendOrg(state: AdminState, id: string, actor: string): AdminState {
  const org = orgById(state, id);
  if (!org || org.status === "suspended") return state;
  const members = new Set(accountsIn(state, id).map((account) => account.id));
  const next = endSessions(
    { ...state, orgs: state.orgs.map((entry) => (entry.id === id ? { ...entry, status: "suspended" } : entry)) },
    members,
  );
  return withAudit(next, actor, "Suspended organization", org.name);
}

export function restoreOrg(state: AdminState, id: string, actor: string): AdminState {
  const org = orgById(state, id);
  if (!org || org.status === "active") return state;
  const next: AdminState = {
    ...state,
    orgs: state.orgs.map((entry) => (entry.id === id ? { ...entry, status: "active" } : entry)),
  };
  return withAudit(next, actor, "Restored organization", org.name);
}

export function subscriptionFor(state: AdminState, orgId: string) {
  return state.subscriptions.find((entry) => entry.orgId === orgId) ?? null;
}

function monthlyFor(seats: number, planId: string, current: number) {
  if (planId === "personal") return 0;
  if (planId === "team") return seats * 8;
  if (planId === "business") return seats * 14;
  return current;
}

export function setOrgPlan(state: AdminState, id: string, planId: string, actor: string): AdminState {
  const org = orgById(state, id);
  const plan = PLANS.find((entry) => entry.id === planId);
  if (!org || !plan || org.planId === plan.id) return state;
  const next: AdminState = {
    ...state,
    orgs: state.orgs.map((entry) => (entry.id === id ? { ...entry, planId: plan.id } : entry)),
    subscriptions: state.subscriptions.map((entry) =>
      entry.orgId === id ? { ...entry, monthly: monthlyFor(org.seats, plan.id, entry.monthly), cancelAtEnd: false } : entry,
    ),
  };
  return withAudit(next, actor, "Changed plan", `${org.name} → ${plan.name}`);
}

export function setSeats(state: AdminState, id: string, seats: number, actor: string): AdminState {
  const org = orgById(state, id);
  if (!org) return state;
  const plan = planById(org.planId);
  const nextSeats = Math.max(1, Math.round(seats));
  if (plan.seatCap !== null && nextSeats > plan.seatCap) return state;
  if (nextSeats === org.seats) return state;
  const next: AdminState = {
    ...state,
    orgs: state.orgs.map((entry) => (entry.id === id ? { ...entry, seats: nextSeats } : entry)),
    subscriptions: state.subscriptions.map((entry) =>
      entry.orgId === id ? { ...entry, monthly: monthlyFor(nextSeats, org.planId, entry.monthly) } : entry,
    ),
  };
  return withAudit(next, actor, "Changed seats", `${org.name} · ${nextSeats}`);
}

export function patchSubscription(state: AdminState, id: string, patch: Partial<Subscription>, actor: string, action: string): AdminState {
  const org = orgById(state, id);
  const current = subscriptionFor(state, id);
  if (!org || !current) return state;
  const next: AdminState = {
    ...state,
    subscriptions: state.subscriptions.map((entry) => (entry.orgId === id ? { ...entry, ...patch, orgId: id } : entry)),
  };
  return withAudit(next, actor, action, org.name);
}

export function setInvoiceStatus(state: AdminState, id: string, status: InvoiceStatus, actor: string): AdminState {
  const invoice = state.invoices.find((entry) => entry.id === id);
  if (!invoice || invoice.status === status) return state;
  const org = orgById(state, invoice.orgId);
  const next: AdminState = {
    ...state,
    invoices: state.invoices.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  const action = status === "paid" ? "Marked invoice paid" : status === "refunded" ? "Refunded invoice" : status === "failed" ? "Marked invoice failed" : "Reopened invoice";
  return withAudit(next, actor, action, `${invoice.number} · ${org?.name ?? "Organization"}`);
}

export function replyTicket(state: AdminState, id: string, reply: string, actor: string): AdminState {
  const ticket = state.tickets.find((entry) => entry.id === id);
  const text = reply.trim();
  if (!ticket || !text) return state;
  const next: AdminState = {
    ...state,
    tickets: state.tickets.map((entry) => (entry.id === id ? { ...entry, reply: text, status: entry.status === "resolved" ? entry.status : "waiting" } : entry)),
  };
  return withAudit(next, actor, "Replied to ticket", ticket.subject);
}

export function setTicketStatus(state: AdminState, id: string, status: TicketStatus, actor: string): AdminState {
  const ticket = state.tickets.find((entry) => entry.id === id);
  if (!ticket || ticket.status === status) return state;
  const next: AdminState = {
    ...state,
    tickets: state.tickets.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  return withAudit(next, actor, status === "resolved" ? "Resolved ticket" : "Reopened ticket", ticket.subject);
}

export function setOperatorStatus(state: AdminState, id: string, status: "active" | "disabled", actor: string): AdminState {
  const operator = state.operators.find((entry) => entry.id === id);
  if (!operator || operator.self || operator.status === status) return state;
  const next: AdminState = {
    ...state,
    operators: state.operators.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  return withAudit(next, actor, status === "disabled" ? "Disabled operator" : "Restored operator", operator.name);
}

export function retryJob(state: AdminState, id: string, actor: string): AdminState {
  const job = state.jobs.find((entry) => entry.id === id);
  if (!job || job.status === "ok") return state;
  const next: AdminState = {
    ...state,
    jobs: state.jobs.map((entry) => (entry.id === id ? { ...entry, status: "ok", when: "Just now", detail: "Retried. The pass finished without reading vault contents." } : entry)),
  };
  return withAudit(next, actor, "Retried job", `${job.name} · ${regionById(state, job.regionId)?.city ?? job.regionId}`);
}

export function setNoticeStatus(state: AdminState, id: string, status: Notice["status"], actor: string): AdminState {
  const notice = state.notices.find((entry) => entry.id === id);
  if (!notice || notice.status === status) return state;
  const next: AdminState = {
    ...state,
    notices: state.notices.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  return withAudit(next, actor, status === "published" ? "Published notice" : "Retracted notice", notice.title);
}

export function addNotice(state: AdminState, title: string, body: string, actor: string): AdminState {
  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  if (!cleanTitle || !cleanBody) return state;
  const notice: Notice = {
    id: `n-${Date.now()}`,
    title: cleanTitle,
    body: cleanBody,
    audience: "Every organization",
    status: "draft",
  };
  return withAudit({ ...state, notices: [notice, ...state.notices] }, actor, "Drafted notice", cleanTitle);
}

export function setRequestStatus(state: AdminState, id: string, status: DataRequest["status"], actor: string): AdminState {
  const request = state.requests.find((entry) => entry.id === id);
  if (!request || request.status === status) return state;
  const org = orgById(state, request.orgId);
  const next: AdminState = {
    ...state,
    requests: state.requests.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  const action = status === "approved" ? "Approved request" : status === "declined" ? "Declined request" : "Reopened request";
  return withAudit(next, actor, action, `${request.kind} · ${org?.name ?? "Organization"}`);
}

export function setAccountStatus(state: AdminState, id: string, status: "active" | "locked", actor: string): AdminState {
  const account = accountById(state, id);
  if (!account || account.status === "invited" || account.status === status) return state;
  let next: AdminState = {
    ...state,
    accounts: state.accounts.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  if (status === "locked") next = endSessions(next, new Set([id]));
  return withAudit(next, actor, status === "locked" ? "Locked account" : "Unlocked account", account.name);
}

export function revokeSession(state: AdminState, id: string, actor: string): AdminState {
  const session = state.sessions.find((entry) => entry.id === id);
  if (!session || session.revoked || session.console) return state;
  const account = accountById(state, session.accountId);
  const next: AdminState = {
    ...state,
    sessions: state.sessions.map((entry) => (entry.id === id ? { ...entry, revoked: true } : entry)),
  };
  return withAudit(next, actor, "Revoked session", `${account?.name ?? "Account"} · ${session.device}`);
}

export function setIncidentStatus(state: AdminState, id: string, status: IncidentStatus, actor: string): AdminState {
  const incident = state.incidents.find((entry) => entry.id === id);
  if (!incident || incident.status === status) return state;
  const next: AdminState = {
    ...state,
    incidents: state.incidents.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  const action = status === "acknowledged" ? "Acknowledged incident" : status === "resolved" ? "Resolved incident" : "Reopened incident";
  return withAudit(next, actor, action, incident.title);
}

export function setFlag(state: AdminState, id: string, enabled: boolean, actor: string): AdminState {
  const flag = state.flags.find((entry) => entry.id === id);
  if (!flag || flag.enabled === enabled) return state;
  const next: AdminState = {
    ...state,
    flags: state.flags.map((entry) => (entry.id === id ? { ...entry, enabled } : entry)),
  };
  return withAudit(next, actor, enabled ? "Enabled flag" : "Disabled flag", flag.name);
}

export function setMaintenance(state: AdminState, armed: boolean, actor: string): AdminState {
  if (state.maintenance.armed === armed) return state;
  const next: AdminState = { ...state, maintenance: { ...state.maintenance, armed } };
  return withAudit(next, actor, armed ? "Armed maintenance" : "Cleared maintenance", state.maintenance.window);
}

export function setRegionStatus(state: AdminState, id: string, status: RegionStatus, actor: string): AdminState {
  const region = regionById(state, id);
  if (!region || region.status === status) return state;
  const next: AdminState = {
    ...state,
    regions: state.regions.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
  };
  const action = status === "draining" ? "Draining region" : status === "healthy" ? "Restored region" : "Marked region degraded";
  return withAudit(next, actor, action, region.name);
}
