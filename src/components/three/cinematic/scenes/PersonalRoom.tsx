"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useCine, useSceneActive } from "../kit/context";
import { S, useDisposables } from "../kit/parts";

/*
 * The Personal Vault bay, dressed as a security operations floor: a curved
 * wall of live dashboards, a dark mirror floor, and concentric cyan and amber
 * rings around the safe. The shell dissolves when the camera lifts out.
 */

export const ROOM_FLOOR_Y = -1.55;
/** Top of the plinth; the safe stands directly on it. */
export const PLINTH_TOP = -1.12;

// Large arc set just behind the platform, so the dashboard fills the camera
// (which sits about 12 units in front of the safe) the way the reference does.
const SCREEN_R = 14;
const SCREEN_ARC = 2.4;
/** Monitor band of the reference photo, mapped across the video wall. */
const CROP_Y = 0.5;
const SCREEN_H = (SCREEN_R * SCREEN_ARC * 587 * CROP_Y) / 1024;
const SCREEN_Y = 3.6;
/** World Z of the middle of the arc (theta = PI). Close enough that the wall fills the shot. */
const SCREEN_Z = -3.0;
/** Physical panels in the video wall. Even counts keep the frames symmetric after the texture flip. */
const WALL_COLS = 5;
const WALL_ROWS = 3;

/** World radius of the polished plate the rings are drawn into. */
const PLATE_R = 8.5;
/** Neon inlay, in plate units. Drawn into a mipmapped texture so the rings stay smooth on the floor. */
const NEON: { r: number; tube: number; color: string; gain: number }[] = [
  { r: 1.45, tube: 0.1, color: "#e7fdff", gain: 1.55 },
  { r: 2.32, tube: 0.16, color: "#6eecff", gain: 1.45 },
  { r: 3.16, tube: 0.12, color: "#2eb6e4", gain: 1.15 },
  { r: 4.25, tube: 0.3, color: "#ff6a28", gain: 1.35 },
  { r: 5.54, tube: 0.18, color: "#46d8ff", gain: 1.45 },
  { r: 6.84, tube: 0.18, color: "#1aa6de", gain: 1.2 },
  { r: 8.14, tube: 0.14, color: "#1578b4", gain: 1.05 },
];

const SCREEN_SHIFT_Z = SCREEN_Z + SCREEN_R;
const THETA = Math.PI - SCREEN_ARC / 2;

/** Dark metal plate plus a glow map that lights only the rings. */
function plateTextures() {
  const size = 2048;
  const albedo = document.createElement("canvas");
  const glow = document.createElement("canvas");
  albedo.width = albedo.height = glow.width = glow.height = size;
  const a = albedo.getContext("2d");
  const g = glow.getContext("2d");
  if (!a || !g) return null;
  const cx = size / 2;
  const px = (r: number) => (r / PLATE_R) * cx;

  const metal = a.createRadialGradient(cx, cx * 0.92, px(0.4), cx, cx, cx);
  metal.addColorStop(0, "#2a3a4c");
  metal.addColorStop(0.42, "#182430");
  metal.addColorStop(0.78, "#101820");
  metal.addColorStop(1, "#0b121a");
  a.fillStyle = metal;
  a.fillRect(0, 0, size, size);

  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.lineCap = "round";

  for (const n of NEON) {
    const radius = px(n.r);
    a.beginPath();
    a.arc(cx, cx, radius, 0, Math.PI * 2);
    a.strokeStyle = "rgba(0, 0, 0, 0.5)";
    a.lineWidth = px(n.tube * 2.4);
    a.stroke();

    g.beginPath();
    g.arc(cx, cx, radius, 0, Math.PI * 2);
    g.strokeStyle = n.color;
    g.shadowColor = n.color;
    g.globalAlpha = 0.45;
    g.lineWidth = px(n.tube * 3.4);
    g.shadowBlur = px(Math.max(n.tube * 2.4, 0.16));
    g.stroke();

    g.globalAlpha = 1;
    g.lineWidth = px(Math.max(n.tube * 0.85, 0.035));
    g.shadowBlur = px(n.tube * 0.7);
    g.stroke();
  }

  g.shadowBlur = 0;
  g.globalAlpha = 1;
  a.beginPath();
  a.arc(cx, cx, px(8.32), 0, Math.PI * 2);
  a.strokeStyle = "rgba(170, 225, 240, 0.4)";
  a.lineWidth = px(0.035);
  a.stroke();

  const tex = (canvas: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };
  return { albedo: tex(albedo), glow: tex(glow) };
}

/**
 * One desktop spanned across a video wall: the photograph is cut into cells
 * with a black gap where each physical frame will sit.
 */
function paintVideoWall(img: HTMLImageElement) {
  const aspect = (SCREEN_R * SCREEN_ARC) / SCREEN_H;
  const w = 2048;
  const h = Math.round(w / aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#05070b";
  ctx.fillRect(0, 0, w, h);
  // Drop the photographed ceiling and floor; keep the monitor band.
  const srcY = img.height * 0.08;
  const srcH = img.height * 0.5;
  ctx.drawImage(img, 0, srcY, img.width, srcH, 0, 0, w, h);

  const gapX = (0.16 / (SCREEN_R * SCREEN_ARC)) * w;
  const gapY = (0.14 / SCREEN_H) * h;
  ctx.fillStyle = "#07090d";
  for (let i = 0; i <= WALL_COLS; i++) ctx.fillRect((i / WALL_COLS) * w - gapX / 2, 0, gapX, h);
  for (let i = 0; i <= WALL_ROWS; i++) ctx.fillRect(0, (i / WALL_ROWS) * h - gapY / 2, w, gapY);

  ctx.strokeStyle = "rgba(186, 214, 236, 0.45)";
  ctx.lineWidth = 2;
  for (let col = 0; col < WALL_COLS; col++) {
    for (let row = 0; row < WALL_ROWS; row++) {
      const x = (col / WALL_COLS) * w + gapX * 0.7;
      const y = (row / WALL_ROWS) * h + gapY * 0.7;
      ctx.strokeRect(x, y, w / WALL_COLS - gapX * 1.4, h / WALL_ROWS - gapY * 1.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(-1, 1);
  tex.offset.set(1, 0);
  return tex;
}

export function PersonalRoom() {
  const { state, quality } = useCine();
  const { active, activeRef } = useSceneActive();
  const reflective = active && !quality.compact && !quality.low;

  const res = useDisposables(() => {
    const photo = new THREE.TextureLoader().load("/visuals/security-center.jpg");
    photo.colorSpace = THREE.SRGBColorSpace;
    photo.anisotropy = 16;
    photo.magFilter = THREE.LinearFilter;
    photo.minFilter = THREE.LinearMipmapLinearFilter;
    photo.wrapS = THREE.RepeatWrapping;
    photo.wrapT = THREE.ClampToEdgeWrapping;
    // Inside the arc the picture is mirrored; the repeat crops to the monitor band.
    photo.repeat.set(-1, CROP_Y);
    photo.offset.set(1, 1 - CROP_Y);

    const shell = (m: THREE.Material) => {
      m.transparent = true;
      m.userData.shell = true;
      return m;
    };
    // Glass over an emissive panel: the picture glows, and the clear coat
    // picks up a little of the room the way a real display does.
    const screenMat = new THREE.MeshPhysicalMaterial({
      map: photo,
      emissiveMap: photo,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.62,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
      side: THREE.BackSide,
      toneMapped: true,
      fog: false,
    });
    const screen = shell(screenMat);
    const made: THREE.Texture[] = [];
    const img = new Image();
    img.onload = () => {
      const wall = paintVideoWall(img);
      if (!wall) return;
      made.push(wall);
      screenMat.map = wall;
      screenMat.emissiveMap = wall;
      screenMat.needsUpdate = true;
    };
    img.src = "/visuals/security-center.jpg";
    const skirt = shell(new THREE.MeshStandardMaterial({ color: "#0c1016", roughness: 0.6, metalness: 0.4, side: THREE.BackSide, fog: false }));
    const bezel = shell(
      new THREE.MeshStandardMaterial({
        color: "#12161c",
        metalness: 0.78,
        roughness: 0.34,
        envMapIntensity: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    const plates = plateTextures();
    const plinthH = PLINTH_TOP - ROOM_FLOOR_Y;
    const arc = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 160, 1, true, THETA, SCREEN_ARC);
    return {
      photo,
      screen,
      skirt,
      bezel,
      made,
      albedo: plates?.albedo ?? null,
      glow: plates?.glow ?? null,
      screenGeo: arc(SCREEN_R, SCREEN_H),
      skirtGeo: arc(SCREEN_R + 0.04, 0.7),
      mullionGeo: new THREE.BoxGeometry(0.22, SCREEN_H + 0.06, 0.14),
      railGeo: arc(SCREEN_R - 0.1, 0.18),
      floorGeo: new THREE.PlaneGeometry(80, 80),
      floorFallback: new THREE.MeshStandardMaterial({ color: "#08141e", roughness: 0.28, metalness: 0.82, envMapIntensity: 0.6, transparent: true }),
      footGeo: new THREE.CylinderGeometry(8.54, 8.68, 0.045, 96),
      foot: new THREE.MeshStandardMaterial({ color: "#1a2836", metalness: 0.84, roughness: 0.32, envMapIntensity: 0.7, transparent: true }),
      plateGeo: new THREE.CircleGeometry(PLATE_R, 128),
      plate: new THREE.MeshStandardMaterial({
        map: plates?.albedo ?? null,
        emissiveMap: plates?.glow ?? null,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 1.45,
        color: "#d5e2ee",
        metalness: 0.55,
        roughness: 0.38,
        envMapIntensity: 0.7,
        transparent: true,
      }),
      spill: new THREE.MeshBasicMaterial({
        map: plates?.glow ?? null,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
      plinthGeo: new THREE.CylinderGeometry(1.7, 1.9, plinthH, 64),
      plinth: new THREE.MeshStandardMaterial({ color: "#161e28", metalness: 0.8, roughness: 0.28, envMapIntensity: 0.9, transparent: true }),
      lipGeo: new THREE.TorusGeometry(1.84, 0.016, 12, 96),
      lip: new THREE.MeshBasicMaterial({ color: new THREE.Color("#b8fbff").multiplyScalar(1.15), toneMapped: false, transparent: true, fog: false }),
    };
  });

  const shell = useRef<THREE.Group>(null);
  const floorMat = useRef<THREE.MeshStandardMaterial & { opacity: number }>(null);
  const wash = useRef<THREE.PointLight>(null);
  const washSide = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (!activeRef.current) return;
    const room = state.personal.room;
    const sh = room * state.personal.shell;
    if (floorMat.current) {
      floorMat.current.opacity = room;
      floorMat.current.transparent = true;
    }
    const fade = (m: THREE.Material, v: number) => {
      m.transparent = v < 0.999;
      m.opacity = v;
      m.depthWrite = v > 0.9;
    };
    fade(res.floorFallback, room);
    fade(res.foot, room);
    fade(res.plate, room);
    fade(res.plinth, room);
    fade(res.lip, room);
    res.spill.opacity = room * 0.34;
    if (wash.current) wash.current.intensity = sh * 18;
    if (washSide.current) washSide.current.intensity = sh * 10;
    if (shell.current) {
      shell.current.visible = sh > 0.003;
      for (const m of [res.screen, res.skirt, res.bezel]) {
        m.transparent = sh < 0.999;
        m.opacity = sh;
        m.depthWrite = sh > 0.9;
      }
    }
  });

  const plinthH = PLINTH_TOP - ROOM_FLOOR_Y;
  const screenBottom = SCREEN_Y - SCREEN_H / 2;
  const mullions = Array.from({ length: WALL_COLS + 1 }, (_, i) => {
    const theta = THETA + (i / WALL_COLS) * SCREEN_ARC;
    const r = SCREEN_R - 0.12;
    return {
      position: [r * Math.sin(theta), SCREEN_Y, r * Math.cos(theta) + SCREEN_SHIFT_Z] as [number, number, number],
      rotation: [0, theta, 0] as [number, number, number],
    };
  });
  const rails = Array.from({ length: WALL_ROWS + 1 }, (_, i) => screenBottom + (i / WALL_ROWS) * SCREEN_H);
  return (
    <group>
      <group ref={shell}>
        {/* theta = PI sits at local z = -R; shift so that point lands at SCREEN_Z. */}
        <mesh geometry={res.screenGeo} material={res.screen} position={[0, SCREEN_Y, SCREEN_SHIFT_Z]} />
        <mesh geometry={res.skirtGeo} material={res.skirt} position={[0, screenBottom - 0.32, SCREEN_SHIFT_Z]} />
        {mullions.map((m, i) => (
          <mesh key={`m${i}`} geometry={res.mullionGeo} material={res.bezel} position={m.position} rotation={m.rotation} />
        ))}
        {rails.map((y, i) => (
          <mesh key={`r${i}`} geometry={res.railGeo} material={res.bezel} position={[0, y, SCREEN_SHIFT_Z]} />
        ))}
      </group>

      {/* Screen light falling on the platform and the safe. */}
      <pointLight ref={wash} position={[0, 2.4, -1.6]} color="#8ee9ff" distance={16} decay={2} intensity={0} />
      <pointLight ref={washSide} position={[0, 1.1, 2.4]} color="#6ad4f0" distance={12} decay={2} intensity={0} />

      <mesh geometry={res.floorGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, ROOM_FLOOR_Y, 0]}>
        {reflective ? (
          <MeshReflectorMaterial
            ref={floorMat as never}
            resolution={384}
            blur={[120, 32]}
            mixBlur={0.55}
            mixStrength={9}
            mirror={0.8}
            roughness={0.22}
            depthScale={0.9}
            minDepthThreshold={0.25}
            maxDepthThreshold={1.3}
            color="#102433"
            metalness={0.82}
            envMapIntensity={0.5}
            transparent
          />
        ) : (
          <primitive object={res.floorFallback} attach="material" />
        )}
      </mesh>

      <mesh geometry={res.plateGeo} material={res.spill} position={[0, ROOM_FLOOR_Y + 0.015, 1.35]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.02, 1.55, 1]} />
      <mesh geometry={res.footGeo} material={res.foot} position={[0, ROOM_FLOOR_Y + 0.03, 0]} />
      <mesh geometry={res.plateGeo} material={res.plate} position={[0, ROOM_FLOOR_Y + 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={res.plinthGeo} material={res.plinth} position={[0, ROOM_FLOOR_Y + plinthH / 2, 0]} />
      <mesh geometry={res.lipGeo} material={res.lip} position={[0, PLINTH_TOP + 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

/**
 * Hardware that makes the central safe read as a real one: barrel hinges down
 * the left edge, a bolt-throw lever, a brass maker's plate and corner bolts.
 * Goes inside the safe's shell group, so it rises with the body.
 */
export function SafeHardware({ width, height, faceZ }: { width: number; height: number; faceZ: number }) {
  const { mat, geo } = S();
  const hx = width / 2;
  return (
    <group>
      {/* Hinges */}
      {[-0.62, 0, 0.62].map((k) => (
        <group key={k} position={[-hx + 0.015, k * height * 0.7, faceZ - 0.02]}>
          <mesh geometry={geo.cyl} material={mat.metalLight} scale={[0.06, 0.34, 0.06]} />
          <mesh geometry={geo.box} material={mat.metalDark} position={[0.07, 0, -0.01]} scale={[0.14, 0.34, 0.03]} />
        </group>
      ))}
      {/* Lever handle on the right */}
      <group position={[hx * 0.64, 0, faceZ + 0.02]}>
        <mesh geometry={geo.cyl} material={mat.metalLight} rotation={[Math.PI / 2, 0, 0]} scale={[0.085, 0.08, 0.085]} />
        <mesh geometry={geo.cyl} material={mat.metalLight} position={[0, -0.12, 0.06]} scale={[0.04, 0.3, 0.04]} />
        <mesh geometry={geo.sphere} material={mat.metalLight} position={[0, -0.29, 0.06]} scale={[0.075, 0.075, 0.075]} />
      </group>
      {/* Maker's plate */}
      <mesh geometry={geo.box} material={mat.metalLight} position={[0, height * 0.37, faceZ + 0.006]} scale={[0.5, 0.09, 0.012]} />
      {/* Corner bolts on the door plate */}
      {[-1, 1].flatMap((ix) =>
        [-1, 1].map((iy) => (
          <mesh key={`${ix}${iy}`} geometry={geo.sphere} material={mat.metalLight} position={[ix * hx * 0.84, iy * height * 0.4, faceZ + 0.004]} scale={[0.035, 0.035, 0.02]} />
        )),
      )}
    </group>
  );
}
