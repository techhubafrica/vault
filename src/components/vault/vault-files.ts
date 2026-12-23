"use client";

import { useEffect, useRef, useState } from "react";

const DB_NAME = "sv-demo-vault";
const STORE = "blobs";
const META_KEY = "sv-demo-files";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_FILES = 6;

export type FileMeta = {
  id: string;
  name: string;
  type: string;
  size: number;
};

export function readFileMeta(): Record<string, FileMeta[]> {
  try {
    const raw = sessionStorage.getItem(META_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as Record<string, FileMeta[]>;
    if (!data || typeof data !== "object") return {};
    return data;
  } catch {
    return {};
  }
}

function writeFileMeta(map: Record<string, FileMeta[]>) {
  sessionStorage.setItem(META_KEY, JSON.stringify(map));
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const request = fn(tx.objectStore(STORE));
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => {
        resolve(request.result as T);
        db.close();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

export function normalizeType(file: File) {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".txt")) return "text/plain";
  return file.type || "application/octet-stream";
}

export function fileAllowed(file: File, imagesOnly: boolean) {
  const type = normalizeType(file);
  const image = type.startsWith("image/") && type !== "image/svg+xml";
  if (image) return true;
  if (imagesOnly) return false;
  return type === "application/pdf" || type === "text/plain";
}

export function isImageMeta(file: FileMeta) {
  return file.type.startsWith("image/") && file.type !== "image/svg+xml";
}

export async function putBlob(id: string, blob: Blob) {
  await run("readwrite", (store) => store.put(blob, id));
}

export async function getBlob(id: string) {
  const result = await run<Blob | undefined>("readonly", (store) => store.get(id));
  return result ?? null;
}

export async function deleteBlob(id: string) {
  await run("readwrite", (store) => store.delete(id));
}

export function clearVaultFiles() {
  try {
    sessionStorage.removeItem(META_KEY);
  } catch {
    /* already gone */
  }
  if (typeof indexedDB === "undefined") return;
  void run("readwrite", (store) => store.clear()).catch(() => undefined);
}

export function imageUrl(files: FileMeta[] | undefined, urls: Record<string, string>) {
  const image = files?.find((file) => isImageMeta(file));
  return image ? urls[image.id] : undefined;
}

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 102.4) / 10} KB`;
  return `${Math.round(size / (1024 * 102.4)) / 10} MB`;
}

export function useVaultFiles() {
  const [meta, setMeta] = useState<Record<string, FileMeta[]>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const urlsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    setMeta(readFileMeta());
  }, []);

  useEffect(() => {
    let gone = false;
    const wanted = new Set(Object.values(meta).flat().map((file) => file.id));
    void (async () => {
      const next: Record<string, string> = { ...urlsRef.current };
      for (const id of Object.keys(next)) {
        if (wanted.has(id)) continue;
        URL.revokeObjectURL(next[id]);
        delete next[id];
      }
      for (const file of Object.values(meta).flat()) {
        if (next[file.id]) continue;
        const blob = await getBlob(file.id);
        if (gone) return;
        if (!blob) continue;
        next[file.id] = URL.createObjectURL(blob);
      }
      if (gone) return;
      urlsRef.current = next;
      setUrls({ ...next });
    })();
    return () => {
      gone = true;
    };
  }, [meta]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(urlsRef.current)) URL.revokeObjectURL(url);
    };
  }, []);

  async function addFiles(itemId: string, list: File[]) {
    const map = readFileMeta();
    const next = [...(map[itemId] ?? [])];
    const errors: string[] = [];
    for (const file of list) {
      if (next.length >= MAX_FILES) {
        errors.push("You can attach up to 6 files on one record.");
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`${file.name} is larger than 4 MB.`);
        continue;
      }
      const type = normalizeType(file);
      if (!fileAllowed(file, false)) {
        errors.push(`${file.name} needs to be a PNG, JPG, WEBP, GIF, PDF, or text file.`);
        continue;
      }
      const id = crypto.randomUUID();
      await putBlob(id, file);
      next.push({ id, name: file.name, type, size: file.size });
    }
    map[itemId] = next;
    writeFileMeta(map);
    setMeta({ ...map });
    return errors;
  }

  async function removeFile(itemId: string, fileId: string) {
    await deleteBlob(fileId).catch(() => undefined);
    const map = readFileMeta();
    map[itemId] = (map[itemId] ?? []).filter((file) => file.id !== fileId);
    if (map[itemId].length === 0) delete map[itemId];
    writeFileMeta(map);
    setMeta({ ...map });
  }

  return { meta, urls, addFiles, removeFile };
}
