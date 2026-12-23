"use client";

import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  camera?: { position: [number, number, number]; fov?: number };
  /** Called once the first frame has been created, so the poster can fade out. */
  onReady?: () => void;
  bloom?: boolean;
  /** Soft circular edge fade (hero) or none (contained scenes). */
  fade?: boolean;
  className?: string;
};

/**
 * Shared canvas wrapper for every SecureVault scene.
 * - Renders only while on screen (frameloop "never" otherwise).
 * - Adapts resolution and drops post-processing when frame rate is poor
 *   (blueprint §10.2 / §13.4).
 * - Uses a procedural environment (no external HDR requests) which keeps the
 *   CSP simple and the third-party surface small (blueprint §12.1).
 * - Scenes receive only decorative state — never secrets (blueprint §11.4).
 */
export default function Scene3D({ children, camera, onReady, bloom = true, fade = false, className }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const maxDpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1.25);
  const [dpr, setDpr] = useState(maxDpr);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "120px",
    });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={className}
      aria-hidden="true"
      style={
        fade
          ? {
              maskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)",
              WebkitMaskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)",
            }
          : undefined
      }
    >
      <Canvas
        frameloop={visible && tabVisible ? "always" : "never"}
        dpr={dpr}
        camera={{ position: camera?.position ?? [0, 0, 8], fov: camera?.fov ?? 40 }}
        gl={{ antialias: !lowPower, alpha: true, powerPreference: "high-performance" }}
        onCreated={() => onReady?.()}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr(1);
            setLowPower(true);
          }}
          onIncline={() => {
            if (!lowPower) setDpr(maxDpr);
          }}
        />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} color="#e4c48a" position={[-5, 2, 3]} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#8d5a2c" position={[5, -1, 2]} scale={[5, 5, 1]} />
          <Lightformer form="ring" intensity={1.15} color="#c4a090" position={[0, 4, -4]} scale={4} />
          <Lightformer form="rect" intensity={0.6} color="#f6f1e8" position={[0, 5, 5]} scale={[8, 1, 1]} />
          <Lightformer form="rect" intensity={0.55} color="#9ec9b8" position={[6, 3, -2]} scale={[1.2, 4, 1]} />
        </Environment>
        {children}
        {bloom && !lowPower && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur levels={4} radius={0.5} intensity={0.62} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
