export type ActivityKind = "reveal" | "copy" | "share" | "revoke" | "travel" | "trash" | "restore" | "unlock" | "lock";

export type ActivityLine = {
  id: string;
  itemId?: string;
  title: string;
  label: string;
  who: string;
  kind: ActivityKind;
  at: number;
};

const KEY = "sv-vault-activity";

export function readActivity(): ActivityLine[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as ActivityLine[];
    return Array.isArray(data) ? data.slice(0, 40) : [];
  } catch {
    return [];
  }
}

export function writeActivity(lines: ActivityLine[]) {
  sessionStorage.setItem(KEY, JSON.stringify(lines.slice(0, 40)));
}

export function pushActivity(lines: ActivityLine[], next: Omit<ActivityLine, "id" | "at">) {
  const line: ActivityLine = { ...next, id: crypto.randomUUID(), at: Date.now() };
  const merged = [line, ...lines].slice(0, 40);
  writeActivity(merged);
  return merged;
}

export function formatWhen(at: number) {
  const delta = Date.now() - at;
  if (delta < 45_000) return "Just now";
  if (delta < 3_600_000) return `${Math.max(1, Math.round(delta / 60_000))} min ago`;
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function activityVerb(kind: ActivityKind) {
  if (kind === "copy") return "copied";
  if (kind === "reveal") return "opened";
  if (kind === "share") return "shared";
  if (kind === "revoke") return "revoked";
  if (kind === "travel") return "changed travel mode";
  if (kind === "trash") return "moved to trash";
  if (kind === "restore") return "restored";
  if (kind === "unlock") return "unlocked the vault";
  return "locked the vault";
}
