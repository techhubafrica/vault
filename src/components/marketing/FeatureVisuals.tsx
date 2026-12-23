/**
 * Feature illustrations for the static marketing sections. Placeholder
 * product UI only — no real account data.
 */

import { Portrait } from "@/components/ui/Portrait";

const frame = "relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-navy";

export function PersonalVisual() {
  const rows = [
    { label: "Google Workspace", meta: "Login · Today · 09:14" },
    { label: "Office Wi-Fi", meta: "Network · Lekki studio" },
    { label: "Recovery codes", meta: "Note · Updated last month" },
    { label: "Travel insurance", meta: "Document · Expires Mar 2027" },
  ];
  return (
    <div className={frame} role="img" aria-label="Illustration of a vault list with logins, network details, notes and documents">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-sm font-medium">Northwind Studio</p>
          <p className="text-xs text-muted">29 records</p>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between px-4 py-3.5">
              <div>
                <p className="text-sm font-medium">{row.label}</p>
                <p className="mt-0.5 text-xs text-muted">{row.meta}</p>
              </div>
              <span className="font-mono text-xs tracking-widest text-muted">••••</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function DeveloperVisual() {
  const envs = [
    { name: "Development", tone: "text-success border-success/40 bg-success/10" },
    { name: "Staging", tone: "text-warning border-warning/40 bg-warning/10" },
    { name: "Production", tone: "text-danger border-danger/40 bg-danger/10" },
  ];
  return (
    <div className={frame} role="img" aria-label="Illustration of project secrets separated into Development, Staging and Production">
      <div className="flex h-full flex-col justify-center gap-3 px-5 py-5">
        {envs.map((env) => (
          <div key={env.name} className="rounded-xl border border-line bg-midnight/70 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${env.tone}`}>{env.name}</span>
              <span className="font-mono text-[11px] text-muted">northwind-web</span>
            </div>
            <p className="mt-2 font-mono text-xs text-muted">DATABASE_URL</p>
            <p className="mt-1 font-mono text-sm tracking-widest text-ink/80">••••••••••••••••</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SharedVisual() {
  const people = [
    { name: "Sam Fine", role: "Owner" },
    { name: "Alex Rivera", role: "Administrator" },
    { name: "Jordan Lee", role: "Editor" },
    { name: "Sam Okonkwo", role: "Viewer" },
  ];
  return (
    <div className={frame} role="img" aria-label="Illustration of a shared studio vault with owner, administrator, editor and viewer">
      <div className="flex h-full flex-col">
        <div className="border-b border-line px-4 py-3">
          <p className="text-sm font-medium">People with access</p>
          <p className="mt-0.5 text-xs text-muted">Northwind Studio · Lagos</p>
        </div>
        <ul className="divide-y divide-line">
          {people.map((person) => (
            <li key={person.name} className="flex items-center justify-between px-4 py-3.5">
              <span className="flex items-center gap-3">
                <Portrait name={person.name} className="h-8 w-8" />
                <p className="text-sm font-medium">{person.name}</p>
              </span>
              <p className="text-xs text-muted">{person.role}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function SecurityVisual() {
  const rows = [
    { label: "GitHub", state: "Reused password" },
    { label: "GitLab", state: "Reused password" },
    { label: "Company bank portal", state: "Weak password" },
  ];
  return (
    <div className={frame} role="img" aria-label="Illustration of a security review listing reused and weak passwords">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-sm font-medium">What needs attention</p>
            <p className="mt-0.5 text-xs text-muted">Checked on this device</p>
          </div>
          <p className="text-2xl font-semibold tabular-nums">72</p>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between px-4 py-3.5">
              <p className="text-sm">{row.label}</p>
              <p className="text-xs text-warning">{row.state}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function StorageVisual() {
  const rows = [
    { t: "Encrypted export", s: "Download a portable backup" },
    { t: "Recovery kit", s: "Keep it somewhere you control" },
    { t: "Version history", s: "Restore an earlier edit" },
    { t: "Trash", s: "Recover a record before it is removed" },
  ];
  return (
    <div className={frame} role="img" aria-label="Illustration of backup, recovery kit, version history and trash">
      <div className="flex h-full flex-col">
        <div className="border-b border-line px-4 py-3">
          <p className="text-sm font-medium">Backup and recovery</p>
          <p className="mt-0.5 text-xs text-muted">You keep the recovery material</p>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.t} className="px-4 py-3.5">
              <p className="text-sm font-medium">{row.t}</p>
              <p className="mt-0.5 text-xs text-muted">{row.s}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
