"use client";

import { useEffect, useState, type DragEvent } from "react";
import { fileAllowed, formatBytes, isImageMeta, MAX_FILE_BYTES, MAX_FILES, type FileMeta } from "./vault-files";

export function Dropzone({
  accept,
  label,
  hint,
  onPick,
}: {
  accept: string;
  label: string;
  hint: string;
  onPick: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  function take(list: FileList | File[] | null) {
    if (!list) return;
    onPick([...list]);
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files);
  }
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-5 text-center ${over ? "border-cyan bg-cyan/10" : "border-line bg-white/[0.03] hover:border-cyan/40"}`}
    >
      <span className="text-sm text-ink">{label}</span>
      <span className="mt-1 text-xs text-muted">{hint}</span>
      <input
        type="file"
        accept={accept}
        multiple
        className="sr-only"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

export const ACCEPT_DOCS = "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,.pdf,.png,.jpg,.jpeg,.webp,.gif,.txt";
export const ACCEPT_IMAGES = "image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif";

export function checkPicked(list: File[], imagesOnly: boolean, already: number) {
  const accepted: File[] = [];
  let error = "";
  for (const file of list) {
    if (already + accepted.length >= MAX_FILES) {
      error = "You can attach up to 6 files on one record.";
      break;
    }
    if (file.size > MAX_FILE_BYTES) {
      error = `${file.name} is larger than 4 MB.`;
      continue;
    }
    if (!fileAllowed(file, imagesOnly)) {
      error = imagesOnly ? "Use a PNG, JPG, WEBP, or GIF." : "Use a PNG, JPG, WEBP, GIF, PDF, or text file.";
      continue;
    }
    accepted.push(file);
  }
  return { accepted, error };
}

export function FileBoard({
  files,
  urls,
  variant,
  label,
  hint,
  accept,
  imagesOnly,
  onAdd,
  onRemove,
}: {
  files: FileMeta[];
  urls: Record<string, string>;
  variant: "gallery" | "strip";
  label: string;
  hint: string;
  accept: string;
  imagesOnly?: boolean;
  onAdd: (files: File[]) => Promise<string[]>;
  onRemove: (id: string) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const lead =
    files.find((file) => file.id === focus) ??
    files.find((file) => isImageMeta(file) || file.type === "application/pdf" || file.type === "text/plain");

  async function pick(list: File[]) {
    const { accepted, error: problem } = checkPicked(list, !!imagesOnly, files.length);
    setError(problem);
    if (!accepted.length) return;
    setBusy(true);
    try {
      const problems = await onAdd(accepted);
      if (problems[0]) setError(problems[0]);
    } catch {
      setError("The file could not be saved in this browser.");
    } finally {
      setBusy(false);
    }
  }

  const previewUrl = lead ? urls[lead.id] : undefined;

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-black/20">
      {variant === "gallery" && lead && previewUrl && isImageMeta(lead) && (
        <div className="bg-[#ebe4d6] p-3">
          <img src={previewUrl} alt={lead.name} className="mx-auto max-h-[28rem] w-full rounded-lg object-contain" />
        </div>
      )}
      {variant === "gallery" && lead && previewUrl && lead.type === "application/pdf" && (
        <iframe title={lead.name} src={previewUrl} className="h-[32rem] w-full bg-white" />
      )}
      {variant === "gallery" && lead && previewUrl && lead.type === "text/plain" && <TextPreview url={previewUrl} name={lead.name} />}
      {files.length > 0 && (
        <ul className="flex gap-2 overflow-x-auto p-3">
          {files.map((file) => {
            const url = urls[file.id];
            const on = lead?.id === file.id;
            return (
              <li key={file.id} className={`flex min-w-[11rem] items-center gap-2 rounded-xl border px-2 py-2 ${on ? "border-cyan/40 bg-cyan/10" : "border-line bg-navy/50"}`}>
                <button type="button" onClick={() => setFocus(file.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  {url && isImageMeta(file) ? (
                    <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-white/10 text-[10px] font-semibold tracking-wide">
                      {file.type === "application/pdf" ? "PDF" : file.type === "text/plain" ? "TXT" : "FILE"}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-xs">{file.name}</span>
                    <span className="block text-[10px] text-muted">{formatBytes(file.size)}</span>
                  </span>
                </button>
                {url && (
                  <a href={url} download={file.name} className="shrink-0 text-[11px] text-cyan">
                    Save
                  </a>
                )}
                <button type="button" onClick={() => onRemove(file.id)} className="shrink-0 text-[11px] text-muted hover:text-ink">
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="p-3 pt-0">
        <Dropzone accept={accept} label={busy ? "Saving…" : label} hint={hint} onPick={(list) => void pick(list)} />
        {error && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}

function TextPreview({ url, name }: { url: string; name: string }) {
  const [text, setText] = useState("Opening…");
  useEffect(() => {
    let gone = false;
    void fetch(url)
      .then((res) => res.text())
      .then((body) => {
        if (!gone) setText(body.slice(0, 4000));
      })
      .catch(() => {
        if (!gone) setText("This text file could not be opened.");
      });
    return () => {
      gone = true;
    };
  }, [url]);
  return (
    <div className="bg-[#101a27] px-4 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{name}</p>
      <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-soft">{text}</pre>
    </div>
  );
}
