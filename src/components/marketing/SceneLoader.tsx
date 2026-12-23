import { HeroPreview } from "./HeroPreview";

export function HeroVisual() {
  return <HeroPreview />;
}

export function TunnelVisual() {
  return (
    <div className="flex h-full items-center justify-center gap-4 px-6 sm:gap-8" aria-hidden="true">
      <div className="w-[42%] rounded-xl border border-line bg-navy px-4 py-4">
        <p className="text-xs text-muted">On your device</p>
        <p className="mt-2 text-sm font-medium">Google Workspace</p>
        <p className="mt-1 font-mono text-xs text-soft">sam@northwind.studio</p>
      </div>
      <p className="text-xs text-muted">Encrypted</p>
      <div className="w-[42%] rounded-xl border border-line bg-navy px-4 py-4">
        <p className="text-xs text-muted">In the service</p>
        <p className="mt-2 font-mono text-xs tracking-widest text-soft">a91c…e04b</p>
        <p className="mt-1 font-mono text-xs tracking-widest text-muted">ciphertext only</p>
      </div>
    </div>
  );
}
