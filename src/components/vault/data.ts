/** Organization records for the vault. Values are fictional and stay in this browser. */

export type Kind = "login" | "document" | "identity" | "card" | "note" | "wifi" | "recovery" | "secret";
export type Env = "Development" | "Staging" | "Production";
export type VaultName = "personal" | "developer" | "shared";
export type SectionId =
  | "overview"
  | "logins"
  | "documents"
  | "identities"
  | "cards"
  | "notes"
  | "secrets"
  | "team"
  | "security"
  | "proof"
  | "activity"
  | "trash"
  | "account";

export type VaultField = {
  id: string;
  label: string;
  value: string;
  secret?: boolean;
  mono?: boolean;
};

export type VaultItem = {
  id: string;
  vault: VaultName;
  kind: Kind;
  title: string;
  subtitle: string;
  updated?: string;
  favorite?: boolean;
  weak?: boolean;
  reused?: boolean;
  created?: boolean;
  env?: Env;
  project?: string;
  /** Card design id, or an identity document style. */
  design?: string;
  deleted?: boolean;
  fields: VaultField[];
};

export const ORG = {
  name: "Northwind Studio",
  legal: "Northwind Studio Ltd",
  detail: "Design and engineering studio",
  city: "Lagos",
  address: "14B Admiralty Way, Lekki",
};

export const KIND_LABEL: Record<Kind, string> = {
  login: "Login",
  document: "Document",
  identity: "Identity",
  card: "Card",
  note: "Secure note",
  wifi: "Wi-Fi",
  recovery: "Recovery codes",
  secret: "Secret",
};

export const SECTIONS: { id: SectionId; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "What the studio has open today" },
  { id: "logins", label: "Logins", hint: "Website, app, and network credentials" },
  { id: "documents", label: "Documents", hint: "Contracts, certificates, and filings" },
  { id: "identities", label: "Identities", hint: "Registration, tax, and identity records" },
  { id: "cards", label: "Cards", hint: "Payment cards and bank accounts" },
  { id: "notes", label: "Notes", hint: "Private notes and recovery codes" },
  { id: "secrets", label: "Secrets", hint: "API keys and environment values" },
  { id: "team", label: "Team", hint: "People and records shared across the studio" },
  { id: "security", label: "Security", hint: "What needs attention" },
  { id: "proof", label: "What we see", hint: "The stored record beside the readable one" },
  { id: "activity", label: "Activity", hint: "Reveals, copies, and shares" },
  { id: "trash", label: "Trash", hint: "Records waiting to be restored or removed" },
  { id: "account", label: "Account", hint: "Plan, seats, and invoices" },
];

export const MEMBERS = [
  { role: "Owner", name: "Sam Fine", email: "sam@northwind.example", detail: "Full control", place: "Lagos" },
  { role: "Administrator", name: "Alex Rivera", email: "alex@northwind.studio", detail: "Manages members", place: "Lagos" },
  { role: "Editor", name: "Jordan Lee", email: "jordan@northwind.studio", detail: "Can edit items", place: "Lagos" },
  { role: "Viewer", name: "Sam Okonkwo", email: "sam.okonkwo@northwind.studio", detail: "Can view items", place: "Abuja" },
];

const REUSED = "river-maple-harbor-42";

export const SAMPLE: VaultItem[] = [
  {
    id: "workspace",
    vault: "personal",
    kind: "login",
    title: "Google Workspace",
    subtitle: "sam@northwind.example",
    updated: "Today · 09:14",
    favorite: true,
    fields: [
      { id: "user", label: "Email", value: "sam@northwind.example" },
      { id: "password", label: "Password", value: "Nw!Studio-Mail-19x", secret: true },
      { id: "site", label: "Website", value: "workspace.google.com" },
    ],
  },
  {
    id: "github",
    vault: "personal",
    kind: "login",
    title: "GitHub",
    subtitle: "northwind-org",
    updated: "Yesterday",
    reused: true,
    fields: [
      { id: "user", label: "Username", value: "northwind-org" },
      { id: "password", label: "Password", value: REUSED, secret: true },
      { id: "site", label: "Website", value: "github.com" },
    ],
  },
  {
    id: "gitlab",
    vault: "personal",
    kind: "login",
    title: "GitLab",
    subtitle: "northwind-org",
    updated: "3 days ago",
    reused: true,
    fields: [
      { id: "user", label: "Username", value: "northwind-org" },
      { id: "password", label: "Password", value: REUSED, secret: true },
      { id: "site", label: "Website", value: "gitlab.com" },
    ],
  },
  {
    id: "bank-portal",
    vault: "personal",
    kind: "login",
    title: "Company bank portal",
    subtitle: "finance@northwind.studio",
    updated: "Last week",
    weak: true,
    fields: [
      { id: "user", label: "Username", value: "finance@northwind.studio" },
      { id: "password", label: "Password", value: "summer2020", secret: true },
      { id: "site", label: "Website", value: "online.harbortrust.example" },
    ],
  },
  {
    id: "office-wifi",
    vault: "personal",
    kind: "wifi",
    title: "Office Wi-Fi",
    subtitle: "Northwind-Studio",
    updated: "12 Jan 2026",
    fields: [
      { id: "network", label: "Network", value: "Northwind-Studio" },
      { id: "password", label: "Password", value: "LekkiOffice-5G-26", secret: true },
      { id: "security", label: "Security", value: "WPA3" },
    ],
  },
  {
    id: "incorporation",
    vault: "personal",
    kind: "document",
    title: "Certificate of incorporation",
    subtitle: "PDF · Company filings",
    updated: "Filed 4 Mar 2024",
    favorite: true,
    fields: [
      { id: "file", label: "File", value: "certificate-of-incorporation.pdf" },
      { id: "ref", label: "Registration reference", value: "RC-1048291", secret: true, mono: true },
      { id: "where", label: "Kept", value: "Company filings" },
    ],
  },
  {
    id: "msa",
    vault: "personal",
    kind: "document",
    title: "Master service agreement",
    subtitle: "PDF · Client contracts",
    updated: "Signed 2 Nov 2026",
    fields: [
      { id: "file", label: "File", value: "msa-harbor-co.pdf" },
      { id: "party", label: "Counterparty", value: "Harbor & Co." },
      { id: "status", label: "Status", value: "Fully signed" },
    ],
  },
  {
    id: "insurance",
    vault: "personal",
    kind: "document",
    title: "Insurance certificate",
    subtitle: "PDF · Cover",
    updated: "Renews 1 Apr 2027",
    fields: [
      { id: "file", label: "File", value: "liability-certificate.pdf" },
      { id: "policy", label: "Policy number", value: "NW-PL-22910", secret: true, mono: true },
      { id: "cover", label: "Cover", value: "Professional liability" },
    ],
  },
  {
    id: "resolution",
    vault: "personal",
    kind: "document",
    title: "Board resolution",
    subtitle: "PDF · Governance",
    updated: "18 Oct 2026",
    fields: [
      { id: "file", label: "File", value: "board-resolution-2026-10.pdf" },
      { id: "matter", label: "Matter", value: "Appointment of a bank signatory" },
    ],
  },
  {
    id: "registration",
    vault: "personal",
    kind: "identity",
    title: "Company registration",
    subtitle: "Corporate Affairs",
    design: "company",
    updated: "Verified this year",
    favorite: true,
    fields: [
      { id: "number", label: "Registration number", value: "RC-1048291", secret: true, mono: true },
      { id: "authority", label: "Authority", value: "Corporate Affairs Commission" },
      { id: "name", label: "Registered name", value: "Northwind Studio Ltd" },
      { id: "address", label: "Registered office", value: "14B Admiralty Way, Lekki, Lagos" },
    ],
  },
  {
    id: "tin",
    vault: "personal",
    kind: "identity",
    title: "Tax identification",
    subtitle: "Finance",
    design: "tax",
    updated: "Checked Jan 2026",
    fields: [
      { id: "number", label: "Tax number", value: "TIN-88392014", secret: true, mono: true },
      { id: "office", label: "Office", value: "Lagos Inland Revenue" },
    ],
  },
  {
    id: "director-id",
    vault: "personal",
    kind: "identity",
    title: "Director identity record",
    subtitle: "National ID",
    design: "national",
    updated: "Expires 2031",
    fields: [
      { id: "name", label: "Name", value: "Sam Fine" },
      { id: "number", label: "Document number", value: "28471930561", secret: true, mono: true },
      { id: "authority", label: "Authority", value: "National Identity Management" },
      { id: "kind", label: "Document", value: "National identity card" },
      { id: "expires", label: "Expires", value: "14 Aug 2031" },
    ],
  },
  {
    id: "passport",
    vault: "personal",
    kind: "identity",
    design: "passport",
    title: "Director passport",
    subtitle: "Travel document",
    updated: "Expires 02 Jun 2032",
    fields: [
      { id: "name", label: "Name", value: "Sam Fine" },
      { id: "number", label: "Passport number", value: "A18472931", secret: true, mono: true },
      { id: "authority", label: "Authority", value: "Nigeria Immigration Service" },
      { id: "expires", label: "Expires", value: "02 Jun 2032" },
    ],
  },
  {
    id: "operating",
    vault: "personal",
    kind: "card",
    title: "Operating account",
    subtitle: "Harbor Trust · 4418",
    updated: "Balance hidden",
    favorite: true,
    fields: [
      { id: "bank", label: "Bank", value: "Harbor Trust" },
      { id: "number", label: "Account number", value: "2084418673", secret: true, mono: true },
      { id: "name", label: "Account name", value: "Northwind Studio Ltd" },
    ],
  },
  {
    id: "company-card",
    vault: "personal",
    kind: "card",
    title: "Company card",
    subtitle: "Visa Infinite · 6467",
    design: "visa-infinite",
    updated: "Expires 08/28",
    favorite: true,
    fields: [
      { id: "network", label: "Network", value: "Visa" },
      { id: "design", label: "Design", value: "Visa Infinite" },
      { id: "holder", label: "Holder", value: "Sam Fine" },
      { id: "expiry", label: "Expires", value: "08 / 28" },
      { id: "number", label: "Card number", value: "4532 1488 3434 6467", secret: true, mono: true },
    ],
  },
  {
    id: "travel-card",
    vault: "personal",
    kind: "card",
    title: "Travel card",
    subtitle: "Mastercard World Elite · 9903",
    design: "mc-world-elite",
    updated: "Expires 11/29",
    fields: [
      { id: "network", label: "Network", value: "Mastercard" },
      { id: "design", label: "Design", value: "Mastercard World Elite" },
      { id: "holder", label: "Holder", value: "Sam Fine" },
      { id: "expiry", label: "Expires", value: "11 / 29" },
      { id: "number", label: "Card number", value: "5425 2334 3010 9903", secret: true, mono: true },
    ],
  },
  {
    id: "supplier-card",
    vault: "personal",
    kind: "card",
    title: "Supplier card",
    subtitle: "American Express Platinum · 0126",
    design: "amex-platinum",
    updated: "Expires 04/30",
    fields: [
      { id: "network", label: "Network", value: "American Express" },
      { id: "design", label: "Design", value: "American Express Platinum" },
      { id: "holder", label: "Holder", value: "Sam Fine" },
      { id: "expiry", label: "Expires", value: "04 / 30" },
      { id: "number", label: "Card number", value: "3742 455554 00126", secret: true, mono: true },
    ],
  },
  {
    id: "ops-debit",
    vault: "personal",
    kind: "card",
    title: "Operations debit",
    subtitle: "Verve · 4418",
    design: "verve-classic",
    updated: "Expires 09/27",
    fields: [
      { id: "network", label: "Network", value: "Verve" },
      { id: "design", label: "Design", value: "Verve Classic" },
      { id: "holder", label: "Holder", value: "Sam Fine" },
      { id: "expiry", label: "Expires", value: "09 / 27" },
      { id: "number", label: "Card number", value: "5061 1200 3344 4418", secret: true, mono: true },
    ],
  },
  {
    id: "runbook",
    vault: "personal",
    kind: "note",
    title: "Vendor onboarding",
    subtitle: "Secure note",
    updated: "Edited Monday",
    fields: [
      {
        id: "body",
        label: "Note",
        value: "New vendors need a signed MSA, a tax form, and a bank letter before the first payment. Finance reviews the pack on Thursdays.",
        secret: true,
      },
    ],
  },
  {
    id: "admin-codes",
    vault: "personal",
    kind: "recovery",
    title: "Workspace recovery codes",
    subtitle: "Backup codes",
    updated: "Generated at setup",
    fields: [
      {
        id: "codes",
        label: "Codes",
        value: "a1b2-c3d4\ne5f6-a7b8\n9c0d-e1f2\n3456-789a",
        secret: true,
        mono: true,
      },
    ],
  },
  {
    id: "alarm-note",
    vault: "personal",
    kind: "note",
    title: "After-hours alarm",
    subtitle: "Secure note",
    updated: "Edited last week",
    fields: [
      {
        id: "body",
        label: "Note",
        value: "The side door code changes on the first Monday. Tell facilities before a late client visit, and leave the spare with reception.",
        secret: true,
      },
    ],
  },
  {
    id: "github-codes",
    vault: "personal",
    kind: "recovery",
    title: "GitHub recovery codes",
    subtitle: "Backup codes",
    updated: "Saved at setup",
    fields: [
      {
        id: "codes",
        label: "Codes",
        value: "k3m9-2pqa\nr8vd-11wx\n0h4c-zz7e\nb6n2-88ty\nq1we-44ui",
        secret: true,
        mono: true,
      },
    ],
  },
  {
    id: "db-dev",
    vault: "developer",
    kind: "secret",
    title: "DATABASE_URL",
    subtitle: "northwind · Development",
    updated: "Today · 11:02",
    project: "northwind",
    env: "Development",
    fields: [
      {
        id: "value",
        label: "Value",
        value: "postgres://northwind:7kQ2mP9v@localhost:5432/northwind",
        secret: true,
        mono: true,
      },
    ],
  },
  {
    id: "db-prod",
    vault: "developer",
    kind: "secret",
    title: "DATABASE_URL",
    subtitle: "northwind · Production",
    updated: "6 days ago",
    project: "northwind",
    env: "Production",
    favorite: true,
    fields: [
      {
        id: "value",
        label: "Value",
        value: "postgres://northwind:pR8wL3nQ@db.northwind.internal:5432/northwind",
        secret: true,
        mono: true,
      },
    ],
  },
  {
    id: "stripe",
    vault: "developer",
    kind: "secret",
    title: "STRIPE_SECRET",
    subtitle: "northwind · Staging",
    updated: "2 days ago",
    project: "northwind",
    env: "Staging",
    fields: [{ id: "value", label: "Value", value: "sk_live_nw_studio_7f3a9c2e", secret: true, mono: true }],
  },
  {
    id: "harbor-key",
    vault: "developer",
    kind: "secret",
    title: "SIGNING_KEY",
    subtitle: "harbor · Production",
    updated: "Yesterday",
    project: "harbor",
    env: "Production",
    fields: [{ id: "value", label: "Value", value: "harbor_sign_9c2e41b7d0aa", secret: true, mono: true }],
  },
  {
    id: "shared-portal",
    vault: "shared",
    kind: "login",
    title: "Client portal",
    subtitle: "clients@northwind.studio",
    updated: "Shared with the team",
    fields: [
      { id: "user", label: "Username", value: "clients@northwind.studio" },
      { id: "password", label: "Password", value: "Harbor-Client-Portal-26", secret: true },
    ],
  },
  {
    id: "shared-router",
    vault: "shared",
    kind: "wifi",
    title: "Office router",
    subtitle: "northwind-router",
    updated: "Shared with administrators",
    fields: [
      { id: "network", label: "Host", value: "192.0.2.1" },
      { id: "password", label: "Password", value: "Lekki-Router-Admin-26", secret: true },
    ],
  },
  {
    id: "shared-msa",
    vault: "shared",
    kind: "document",
    title: "Standard contract template",
    subtitle: "PDF · Shared",
    updated: "Visible to editors",
    fields: [
      { id: "file", label: "File", value: "northwind-msa-template.pdf" },
      { id: "use", label: "Use", value: "Starting point for new client agreements" },
    ],
  },
];

const ITEMS_KEY = "sv-demo-items-v3";
const TRASH_KEY = "sv-demo-trash-v1";
const TRAVEL_KEY = "sv-demo-travel-v1";
const SAMPLE_GONE_KEY = "sv-demo-sample-gone";

export function readExtraItems(): VaultItem[] {
  try {
    const raw = sessionStorage.getItem(ITEMS_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as VaultItem[];
    if (!Array.isArray(data)) return [];
    return data.filter((item) => item && typeof item.id === "string" && typeof item.title === "string" && Array.isArray(item.fields)).slice(0, 30);
  } catch {
    return [];
  }
}

export function writeExtraItems(items: VaultItem[]) {
  sessionStorage.setItem(ITEMS_KEY, JSON.stringify(items.slice(0, 30)));
}

export function clearExtraItems() {
  try {
    sessionStorage.removeItem(ITEMS_KEY);
    sessionStorage.removeItem(TRASH_KEY);
    sessionStorage.removeItem(TRAVEL_KEY);
    sessionStorage.removeItem(SAMPLE_GONE_KEY);
  } catch {
    /* already gone */
  }
}

export function stripCardSecrets(item: VaultItem): VaultItem {
  if (item.kind !== "card") return item;
  return { ...item, fields: item.fields.filter((field) => field.id !== "cvv" && field.id !== "pin") };
}

export function isTravelHeld(item: VaultItem) {
  return item.kind === "card" || item.kind === "secret" || item.vault === "developer";
}

export function readTrash(): VaultItem[] {
  try {
    const raw = sessionStorage.getItem(TRASH_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as VaultItem[];
    return Array.isArray(data) ? data.filter((item) => item && typeof item.id === "string") : [];
  } catch {
    return [];
  }
}

export function writeTrash(items: VaultItem[]) {
  sessionStorage.setItem(TRASH_KEY, JSON.stringify(items.slice(0, 40)));
}

export function readGoneSample(): string[] {
  try {
    const raw = sessionStorage.getItem(SAMPLE_GONE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as string[];
    return Array.isArray(data) ? data.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function writeGoneSample(ids: string[]) {
  sessionStorage.setItem(SAMPLE_GONE_KEY, JSON.stringify(ids));
}

export function readTravelSeal(): string | null {
  try {
    return sessionStorage.getItem(TRAVEL_KEY);
  } catch {
    return null;
  }
}

export function writeTravelSeal(value: string | null) {
  if (!value) sessionStorage.removeItem(TRAVEL_KEY);
  else sessionStorage.setItem(TRAVEL_KEY, value);
}

export function inSection(item: VaultItem, section: SectionId) {
  if (item.deleted) return section === "trash";
  if (section === "trash") return false;
  if (section === "overview" || section === "security" || section === "account" || section === "proof" || section === "activity") return false;
  if (section === "team") return item.vault === "shared";
  if (item.vault === "shared") return false;
  if (section === "logins") return item.kind === "login" || item.kind === "wifi";
  if (section === "documents") return item.kind === "document";
  if (section === "identities") return item.kind === "identity";
  if (section === "cards") return item.kind === "card";
  if (section === "notes") return item.kind === "note" || item.kind === "recovery";
  if (section === "secrets") return item.kind === "secret" || item.vault === "developer";
  return false;
}

export function itemsFor(items: VaultItem[], section: SectionId, env: Env | "All", query: string) {
  const q = query.trim().toLowerCase().replace(/[-_\s]+/g, "");
  return items
    .filter((item) => {
      if (!inSection(item, section)) return false;
      if (section === "secrets" && env !== "All" && item.env !== env) return false;
      if (!q) return true;
      const hay = [item.title, item.subtitle, item.project, item.updated, ...item.fields.filter((f) => !f.secret).map((f) => f.value)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .replace(/[-_\s]+/g, "");
      return hay.includes(q);
    })
    .sort((a, b) => {
      if (!!a.created !== !!b.created) return a.created ? -1 : 1;
      if (!!a.favorite !== !!b.favorite) return a.favorite ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
}

export function sectionFor(item: VaultItem): SectionId {
  if (item.vault === "shared") return "team";
  if (item.kind === "secret" || item.vault === "developer") return "secrets";
  if (item.kind === "login" || item.kind === "wifi") return "logins";
  if (item.kind === "document") return "documents";
  if (item.kind === "identity") return "identities";
  if (item.kind === "card") return "cards";
  return "notes";
}

const SUGGEST = ["amber", "cedar", "flint", "harbor", "lumen", "maple", "north", "quartz", "river", "willow"];

export function suggestSecret() {
  const pool = [...SUGGEST];
  const buf = new Uint32Array(4);
  crypto.getRandomValues(buf);
  const words: string[] = [];
  for (let i = 0; i < 3; i++) {
    const j = i + (buf[i] % (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    words.push(pool[i]);
  }
  return `${words.join("-")}-${(buf[3] % 90) + 10}`;
}
