import { Portrait } from "@/components/ui/Portrait";

const ROWS = [
  { title: "Google Workspace", meta: "Login · Today · 09:14" },
  { title: "Certificate of incorporation", meta: "Document · Filed 4 Mar 2024" },
  { title: "Company card", meta: "Visa · •••• 6467" },
  { title: "GitHub", meta: "Login · Needs a new password" },
];

export function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
      <div className="overflow-hidden rounded-2xl border border-line bg-navy shadow-[0_24px_80px_-40px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-3">
            <Portrait name="Sam Fine" className="h-9 w-9" />
            <div>
              <p className="text-sm font-medium">Sam Fine</p>
              <p className="text-xs text-muted">Northwind Studio · Lagos</p>
            </div>
          </div>
          <p className="text-xs text-muted">Vault open</p>
        </div>
        <ul className="divide-y divide-line">
          {ROWS.map((row) => (
            <li key={row.title} className="flex items-center justify-between px-4 py-3.5">
              <div>
                <p className="text-sm font-medium">{row.title}</p>
                <p className="mt-0.5 text-xs text-muted">{row.meta}</p>
              </div>
              <span className="font-mono text-xs tracking-widest text-muted">••••</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-muted">
          <span>29 records</span>
          <span>3 need a look</span>
        </div>
      </div>
    </div>
  );
}
