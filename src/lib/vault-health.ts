import type { VaultItem } from "@/components/vault/data";

const WEAK = /^(password|passw0rd|123456|qwerty|letmein|welcome|admin|summer\d*)$/i;

export function secretOf(item: VaultItem) {
  return item.fields.find((field) => field.id === "password" || field.id === "value")?.value ?? "";
}

export function isWeakSecret(value: string) {
  if (!value) return false;
  if (value.length < 12) return true;
  if (WEAK.test(value)) return true;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((rule) => rule.test(value)).length;
  return classes < 2;
}

export function withHealth(items: VaultItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const secret = secretOf(item);
    if (!secret) continue;
    counts.set(secret, (counts.get(secret) ?? 0) + 1);
  }
  return items.map((item) => {
    const secret = secretOf(item);
    if (!secret) return { ...item, weak: false, reused: false };
    return {
      ...item,
      weak: isWeakSecret(secret),
      reused: (counts.get(secret) ?? 0) > 1,
    };
  });
}

export async function sha1Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** k-anonymity: only the first 5 SHA-1 characters leave the device. */
export async function breachCount(password: string) {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "Add-Padding": "true" },
  });
  if (!response.ok) throw new Error("The breach list could not be reached.");
  const body = await response.text();
  for (const line of body.split("\n")) {
    const [head, count] = line.trim().split(":");
    if (head === suffix) return Number(count) || 0;
  }
  return 0;
}
