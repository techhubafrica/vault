/** The only sign-in accepted by this preview. */
export const TEST_LOGIN = {
  email: "sam@northwind.example",
  password: "Northwind-Vault-26",
  recovery: "A7C4-91E2-0B58-D3F6-4A19-CE70-82B5-6D31",
} as const;

/** Preview identity. The password is never stored. "Keep me signed in" uses localStorage; otherwise the session lasts for this tab. */

export type DemoSession = { name: string; email: string };

const KEY = "sv-demo-session";
const KEPT_KEY = "sv-demo-session-kept";

function parse(raw: string | null): DemoSession | null {
  if (!raw) return null;
  const data = JSON.parse(raw) as Partial<DemoSession>;
  if (typeof data.email !== "string" || typeof data.name !== "string") return null;
  if (!data.email || !data.name) return null;
  return { name: nameFromEmail(data.email) === "Sam Fine" ? "Sam Fine" : data.name, email: data.email };
}

export function readSession(): DemoSession | null {
  try {
    const tab = parse(sessionStorage.getItem(KEY));
    if (tab) return tab;
    const kept = parse(localStorage.getItem(KEPT_KEY));
    if (!kept) return null;
    sessionStorage.setItem(KEY, JSON.stringify(kept));
    return kept;
  } catch {
    return null;
  }
}

export function writeSession(session: DemoSession, remember = false) {
  const raw = JSON.stringify(session);
  sessionStorage.setItem(KEY, raw);
  if (remember) localStorage.setItem(KEPT_KEY, raw);
  else localStorage.removeItem(KEPT_KEY);
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEPT_KEY);
  } catch {
    /* already gone */
  }
}

export function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  if (local.toLowerCase() === "sam" || local.toLowerCase() === "samfine") return "Sam Fine";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  if (!cleaned) return "Vault";
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
