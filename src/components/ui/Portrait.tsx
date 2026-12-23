const PHOTOS: Record<string, string> = {
  "Sam Fine": "/people/sam-fine.jpg",
  "Alex Rivera": "/people/alex-rivera.jpg",
  "Jordan Lee": "/people/jordan-lee.jpg",
  "Sam Okonkwo": "/people/sam-okonkwo.jpg",
  "Maya Chen": "/people/maya-chen.jpg",
  "Chris Adeyemi": "/people/chris-adeyemi.jpg",
  "Priya Shah": "/people/priya-shah.jpg",
  "Noah Berg": "/people/noah-berg.jpg",
  "Rita Nkosi": "/people/rita-nkosi.jpg",
  "Ama Osei": "/people/ama-osei.jpg",
  "Helen Ward": "/people/helen-ward.jpg",
  "Ines Navarro": "/people/ines-navarro.jpg",
  "Ren Okada": "/people/ren-okada.jpg",
  "Lars Meier": "/people/lars-meier.jpg",
  "Sofie Berg": "/people/sofie-berg.jpg",
  "Nia Cole": "/people/nia-cole.jpg",
  "Evan Brooks": "/people/evan-brooks.jpg",
  "Lina Costa": "/people/lina-costa.jpg",
};

const FACES: Record<
  string,
  { skin: string; hair: string; shirt: string; bg: string; hairStyle: "short" | "crop" | "wave" | "bun" }
> = {
  "Sam Fine": { skin: "#c6865a", hair: "#1c1410", shirt: "#2c3d4a", bg: "#d9c4a8", hairStyle: "short" },
  "Alex Rivera": { skin: "#e0b089", hair: "#3a2418", shirt: "#3d4f3a", bg: "#c9d4c4", hairStyle: "wave" },
  "Jordan Lee": { skin: "#f0c7a0", hair: "#2a2118", shirt: "#4a3b55", bg: "#d7cfe0", hairStyle: "crop" },
  "Sam Okonkwo": { skin: "#8d5a3c", hair: "#140e0c", shirt: "#3a4558", bg: "#cfc6b8", hairStyle: "short" },
  "Maya Chen": { skin: "#efc9a4", hair: "#1a1412", shirt: "#4a3a32", bg: "#e0d2c4", hairStyle: "bun" },
  "Chris Adeyemi": { skin: "#a56b45", hair: "#1b120e", shirt: "#2f3d4c", bg: "#c8d0d6", hairStyle: "crop" },
  "Priya Shah": { skin: "#c99262", hair: "#241610", shirt: "#4d3c48", bg: "#e2d4cc", hairStyle: "wave" },
  "Noah Berg": { skin: "#f1d0b0", hair: "#6a4a28", shirt: "#3c4650", bg: "#d5dbe0", hairStyle: "short" },
  "Rita Nkosi": { skin: "#7a4a32", hair: "#120c0a", shirt: "#3d4a3c", bg: "#d4cfc4", hairStyle: "bun" },
  "Ama Osei": { skin: "#9a6240", hair: "#1a100c", shirt: "#3a4654", bg: "#d0d6dc", hairStyle: "crop" },
  "Helen Ward": { skin: "#f0d2b4", hair: "#8a6a48", shirt: "#4a4250", bg: "#e4dcd4", hairStyle: "wave" },
  "Ines Navarro": { skin: "#d8a57a", hair: "#2c1c14", shirt: "#3e4a3a", bg: "#d8d2c6", hairStyle: "bun" },
  "Ren Okada": { skin: "#efc8a6", hair: "#1c1614", shirt: "#3a404c", bg: "#d4d8de", hairStyle: "short" },
  "Lars Meier": { skin: "#f2d4b6", hair: "#c4b08a", shirt: "#3c4654", bg: "#d8dde2", hairStyle: "crop" },
  "Sofie Berg": { skin: "#f3d6ba", hair: "#d8c49a", shirt: "#4a3e48", bg: "#e0d8d2", hairStyle: "wave" },
  "Nia Cole": { skin: "#b87a52", hair: "#1a120e", shirt: "#2f3c48", bg: "#cfd4d8", hairStyle: "bun" },
  "Evan Brooks": { skin: "#e8c09a", hair: "#3a2a1c", shirt: "#3a444e", bg: "#d6dbe0", hairStyle: "short" },
  "Lina Costa": { skin: "#d4a078", hair: "#2a1c14", shirt: "#443c48", bg: "#ddd4cc", hairStyle: "wave" },
};

function hashName(name: string) {
  let n = 0;
  for (let i = 0; i < name.length; i++) n = (n * 31 + name.charCodeAt(i)) >>> 0;
  return n;
}

function fallback(name: string) {
  const skins = ["#c6865a", "#e0b089", "#8d5a3c", "#f0c7a0", "#a56b45"];
  const hairs = ["#1c1410", "#3a2418", "#6a4a28", "#8a6a48"];
  const shirts = ["#2c3d4a", "#3d4f3a", "#4a3b55", "#3a4558"];
  const bgs = ["#d9c4a8", "#c9d4c4", "#d7cfe0", "#cfc6b8"];
  const styles = ["short", "crop", "wave", "bun"] as const;
  const n = hashName(name || "person");
  return {
    skin: skins[n % skins.length],
    hair: hairs[(n >> 3) % hairs.length],
    shirt: shirts[(n >> 5) % shirts.length],
    bg: bgs[(n >> 7) % bgs.length],
    hairStyle: styles[(n >> 9) % styles.length],
  };
}

export function Portrait({
  name,
  className = "h-10 w-10",
  rounded = "rounded-full",
}: {
  name: string;
  className?: string;
  rounded?: string;
}) {
  const photo = PHOTOS[name];
  if (photo) {
    return <img src={photo} alt="" loading="lazy" decoding="async" className={`${className} ${rounded} object-cover`} />;
  }
  const face = FACES[name] ?? fallback(name);
  const id = `p-${hashName(name).toString(36)}`;
  return (
    <svg viewBox="0 0 64 64" className={`${className} ${rounded} overflow-hidden`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={face.bg} />
          <stop offset="1" stopColor="#b7aa9a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${id}-bg)`} />
      <ellipse cx="32" cy="58" rx="20" ry="14" fill={face.shirt} />
      <rect x="27" y="38" width="10" height="10" rx="3" fill={face.skin} />
      <ellipse cx="32" cy="30" rx="13.5" ry="15.5" fill={face.skin} />
      {face.hairStyle === "bun" ? (
        <>
          <ellipse cx="32" cy="18" rx="14.5" ry="10" fill={face.hair} />
          <circle cx="32" cy="10" r="5.2" fill={face.hair} />
        </>
      ) : face.hairStyle === "wave" ? (
        <path d="M18 30c0-12 6-18 14-18s14 6 14 18c-3-6-8-8-14-8s-11 2-14 8Z" fill={face.hair} />
      ) : face.hairStyle === "crop" ? (
        <path d="M19 28c1-11 6-16 13-16s12 5 13 16c-4-5-8-7-13-7s-9 2-13 7Z" fill={face.hair} />
      ) : (
        <path d="M18.5 29c.5-12 6.5-18 13.5-18s13 6 13.5 18c-2.5-7-7-10-13.5-10S21 22 18.5 29Z" fill={face.hair} />
      )}
      <ellipse cx="26.5" cy="30.5" rx="1.5" ry="1.8" fill="#2a211c" />
      <ellipse cx="37.5" cy="30.5" rx="1.5" ry="1.8" fill="#2a211c" />
      <path d="M28.5 38.2c1.4 1.4 5.6 1.4 7 0" fill="none" stroke="#8a5a42" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
