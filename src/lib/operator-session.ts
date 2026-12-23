/** Operator preview. Separate from the member vault session. */

export const OPERATOR_LOGIN = {
  email: "console@securevault.example",
  password: "console@securevault.example",
  name: "Nia Cole",
} as const;

export type OperatorSession = { name: string; email: string };

const KEY = "sv-operator-session";
const KEPT_KEY = "sv-operator-session-kept";

function parse(raw: string | null): OperatorSession | null {
  if (!raw) return null;
  const data = JSON.parse(raw) as Partial<OperatorSession>;
  if (typeof data.email !== "string" || typeof data.name !== "string") return null;
  if (!data.email || !data.name) return null;
  const name = data.name === "Sam Fine" && data.email === OPERATOR_LOGIN.email ? OPERATOR_LOGIN.name : data.name;
  return { name, email: data.email };
}

export function readOperatorSession(): OperatorSession | null {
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

export function writeOperatorSession(session: OperatorSession, remember = false) {
  const raw = JSON.stringify(session);
  sessionStorage.setItem(KEY, raw);
  if (remember) localStorage.setItem(KEPT_KEY, raw);
  else localStorage.removeItem(KEPT_KEY);
}

export function clearOperatorSession() {
  try {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEPT_KEY);
  } catch {
    /* already gone */
  }
}
