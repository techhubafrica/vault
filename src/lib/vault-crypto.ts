/** Client-side vault crypto for the local preview. Keys stay in this tab's memory. */

const te = new TextEncoder();
const td = new TextDecoder();

export type SealedBlob = {
  iv: string;
  ct: string;
  aad: string;
};

export type VaultEnvelope = {
  salt: string;
  wrapped: SealedBlob;
  recoveryWrapped: SealedBlob;
  recoveryHint: string;
};

const ENVELOPE_KEY = "sv-vault-envelope";
const RECOVERY_KEY = "sv-vault-recovery-preview";

let vaultKey: CryptoKey | null = null;
let wrappingKey: CryptoKey | null = null;

function bytes(buf: ArrayBuffer | Uint8Array) {
  return buf instanceof Uint8Array ? buf : new Uint8Array(buf);
}

function asBuffer(view: Uint8Array) {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy;
}

export function toB64(buf: ArrayBuffer | Uint8Array) {
  const view = bytes(buf);
  let out = "";
  for (const value of view) out += String.fromCharCode(value);
  return btoa(out);
}

export function fromB64(value: string) {
  const bin = atob(value);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomBytes(length: number) {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

export function hex(buf: ArrayBuffer | Uint8Array) {
  return [...bytes(buf)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

export function formatRecoveryKey(raw: Uint8Array) {
  const value = hex(raw).toUpperCase();
  return value.match(/.{1,4}/g)?.join("-") ?? value;
}

export function parseRecoveryKey(value: string) {
  const clean = value.replace(/[^0-9a-f]/gi, "");
  if (clean.length !== 32) return null;
  const out = new Uint8Array(16);
  for (let i = 0; i < 16; i++) out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function makeRecoveryKey() {
  return formatRecoveryKey(randomBytes(16));
}

async function importAes(raw: Uint8Array, extractable = false) {
  return crypto.subtle.importKey("raw", asBuffer(raw), { name: "AES-GCM", length: 256 }, extractable, ["encrypt", "decrypt"]);
}

export async function deriveWrappingKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", asBuffer(te.encode(password)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: asBuffer(salt), iterations: 210_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function deriveRecoveryKey(recovery: string) {
  const raw = parseRecoveryKey(recovery);
  if (!raw) throw new Error("Enter the 32-character recovery key.");
  const material = await crypto.subtle.importKey("raw", asBuffer(raw), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: te.encode("securevault-recovery"), info: te.encode("account-key") },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function seal(key: CryptoKey, payload: Uint8Array, aad: string): Promise<SealedBlob> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: asBuffer(iv), additionalData: te.encode(aad) }, key, asBuffer(payload));
  return { iv: toB64(iv), ct: toB64(ct), aad };
}

export async function open(key: CryptoKey, blob: SealedBlob) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: asBuffer(fromB64(blob.iv)), additionalData: te.encode(blob.aad) },
    key,
    asBuffer(fromB64(blob.ct)),
  );
  return new Uint8Array(plain);
}

export async function sealJson(key: CryptoKey, value: unknown, aad: string) {
  return seal(key, te.encode(JSON.stringify(value)), aad);
}

export async function openJson<T>(key: CryptoKey, blob: SealedBlob) {
  return JSON.parse(td.decode(await open(key, blob))) as T;
}

export function readEnvelope(): VaultEnvelope | null {
  try {
    const raw = sessionStorage.getItem(ENVELOPE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as VaultEnvelope;
    if (!data?.salt || !data.wrapped || !data.recoveryWrapped) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeEnvelope(envelope: VaultEnvelope) {
  sessionStorage.setItem(ENVELOPE_KEY, JSON.stringify(envelope));
}

export function clearEnvelope() {
  try {
    sessionStorage.removeItem(ENVELOPE_KEY);
    sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    /* already gone */
  }
}

export function rememberPreviewRecovery(key: string) {
  sessionStorage.setItem(RECOVERY_KEY, key);
}

export function readPreviewRecovery() {
  try {
    return sessionStorage.getItem(RECOVERY_KEY);
  } catch {
    return null;
  }
}

export function vaultUnlocked() {
  return vaultKey !== null;
}

export function currentVaultKey() {
  return vaultKey;
}

export function lockVaultKeys() {
  vaultKey = null;
  wrappingKey = null;
}

export async function createVault(password: string, recovery: string) {
  const salt = randomBytes(16);
  wrappingKey = await deriveWrappingKey(password, salt);
  const rawVault = randomBytes(32);
  vaultKey = await importAes(rawVault);
  const recoveryKey = await deriveRecoveryKey(recovery);
  const envelope: VaultEnvelope = {
    salt: toB64(salt),
    wrapped: await seal(wrappingKey, rawVault, "vault-key"),
    recoveryWrapped: await seal(recoveryKey, rawVault, "vault-key-recovery"),
    recoveryHint: recovery.slice(0, 4),
  };
  writeEnvelope(envelope);
  rememberPreviewRecovery(recovery);
  return envelope;
}

export async function unlockWithPassword(password: string) {
  const envelope = readEnvelope();
  if (!envelope) return false;
  wrappingKey = await deriveWrappingKey(password, fromB64(envelope.salt));
  try {
    const raw = await open(wrappingKey, envelope.wrapped);
    vaultKey = await importAes(raw);
    return true;
  } catch {
    wrappingKey = null;
    vaultKey = null;
    return false;
  }
}

export async function unlockWithRecovery(recovery: string) {
  const envelope = readEnvelope();
  if (!envelope) return false;
  try {
    const recoveryKey = await deriveRecoveryKey(recovery);
    const raw = await open(recoveryKey, envelope.recoveryWrapped);
    vaultKey = await importAes(raw);
    return true;
  } catch {
    vaultKey = null;
    return false;
  }
}

export async function ensureVault(password: string, recovery = makeRecoveryKey()) {
  if (vaultKey) return true;
  if (readEnvelope()) return unlockWithPassword(password);
  await createVault(password, recovery);
  return true;
}

export async function encryptRecord(item: unknown, recordId: string) {
  if (!vaultKey) throw new Error("The vault is locked.");
  return sealJson(vaultKey, item, `record:${recordId}:v1`);
}

export async function fingerprint(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", te.encode(value));
  return hex(digest).slice(0, 16).toUpperCase().match(/.{1,4}/g)?.join(" ") ?? "";
}
