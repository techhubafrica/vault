/** Demonstration card art. Numbers are published test PANs, not live accounts. */

export type NetworkId =
  | "visa"
  | "mastercard"
  | "amex"
  | "discover"
  | "unionpay"
  | "jcb"
  | "diners"
  | "maestro"
  | "verve"
  | "rupay"
  | "elo";

export type MarkTone = "light" | "dark" | "gold";
export type Pattern = "plain" | "guilloche" | "mesh" | "carbon" | "diamond" | "waves" | "brush";
export type PanGroups = "quad" | "amex" | "diners";

export type CardDesign = {
  id: string;
  network: NetworkId;
  name: string;
  bg: string;
  color: string;
  muted: string;
  chip: "gold" | "silver";
  mark: MarkTone;
  pattern: Pattern;
  edge?: string;
  holo?: boolean;
  band?: string;
};

export type CardNetwork = {
  id: NetworkId;
  name: string;
  pan: number;
  cvv: number;
  groups: PanGroups;
  /** Luhn-valid test number. */
  sample: string;
  designs: CardDesign[];
};

function designs(network: NetworkId, rows: Omit<CardDesign, "network">[]): CardDesign[] {
  return rows.map((row) => ({ ...row, network }));
}

export const NETWORKS: CardNetwork[] = [
  {
    id: "visa",
    name: "Visa",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "4242424242424242",
    designs: designs("visa", [
      {
        id: "visa-classic",
        name: "Classic",
        bg: "linear-gradient(128deg, #1a1f71 0%, #2547a0 46%, #3d7ec9 100%)",
        color: "#f8fafc",
        muted: "rgb(248 250 252 / 0.72)",
        chip: "gold",
        mark: "light",
        pattern: "waves",
        holo: true,
      },
      {
        id: "visa-gold",
        name: "Gold",
        bg: "linear-gradient(128deg, #f8e7b8 0%, #e0c16a 36%, #a67c2d 74%, #f3e0b0 100%)",
        color: "#2a210f",
        muted: "rgb(42 33 15 / 0.68)",
        chip: "gold",
        mark: "dark",
        pattern: "brush",
        edge: "#fff4d2",
      },
      {
        id: "visa-platinum",
        name: "Platinum",
        bg: "linear-gradient(120deg, #f7f8fa 0%, #d5dbe3 34%, #9aa6b5 68%, #eef2f6 100%)",
        color: "#1a2330",
        muted: "rgb(26 35 48 / 0.65)",
        chip: "silver",
        mark: "dark",
        pattern: "brush",
        edge: "#ffffff",
      },
      {
        id: "visa-signature",
        name: "Signature",
        bg: "linear-gradient(145deg, #071833 0%, #12315f 42%, #1a4b8c 70%, #0a1c38 100%)",
        color: "#f5f8ff",
        muted: "rgb(245 248 255 / 0.7)",
        chip: "silver",
        mark: "light",
        pattern: "guilloche",
        holo: true,
      },
      {
        id: "visa-infinite",
        name: "Infinite",
        bg: "linear-gradient(155deg, #3a3a3a 0%, #0e0e0e 40%, #1c1c1c 64%, #050505 100%)",
        color: "#f6f1e6",
        muted: "rgb(246 241 230 / 0.68)",
        chip: "gold",
        mark: "gold",
        pattern: "carbon",
        edge: "#d4af37",
        holo: true,
      },
    ]),
  },
  {
    id: "mastercard",
    name: "Mastercard",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "5555555555554444",
    designs: designs("mastercard", [
      {
        id: "mc-standard",
        name: "Standard",
        bg: "linear-gradient(145deg, #2c2c2c 0%, #141414 58%, #0a0a0a 100%)",
        color: "#f8fafc",
        muted: "rgb(248 250 252 / 0.7)",
        chip: "gold",
        mark: "light",
        pattern: "mesh",
        holo: true,
      },
      {
        id: "mc-debit",
        name: "Debit",
        bg: "linear-gradient(160deg, #ffffff 0%, #eef2f6 100%)",
        color: "#1a1a1a",
        muted: "rgb(26 26 26 / 0.62)",
        chip: "silver",
        mark: "dark",
        pattern: "plain",
        edge: "#d7dde6",
      },
      {
        id: "mc-gold",
        name: "Gold",
        bg: "linear-gradient(128deg, #f8e7b8 0%, #d4af37 42%, #8d6b2f 82%, #f3e0b0 100%)",
        color: "#241c0c",
        muted: "rgb(36 28 12 / 0.68)",
        chip: "gold",
        mark: "dark",
        pattern: "brush",
        edge: "#fff1c9",
      },
      {
        id: "mc-world",
        name: "World",
        bg: "linear-gradient(160deg, #1a1a1a 0%, #12080a 46%, #4a1218 100%)",
        color: "#fff7f7",
        muted: "rgb(255 247 247 / 0.7)",
        chip: "gold",
        mark: "light",
        pattern: "waves",
        edge: "#e10600",
        holo: true,
      },
      {
        id: "mc-world-elite",
        name: "World Elite",
        bg: "linear-gradient(155deg, #2b261c 0%, #0c0c0c 48%, #1a160f 100%)",
        color: "#f6efe2",
        muted: "rgb(246 239 226 / 0.68)",
        chip: "gold",
        mark: "gold",
        pattern: "diamond",
        edge: "#e0c16a",
        holo: true,
      },
    ]),
  },
  {
    id: "amex",
    name: "American Express",
    pan: 15,
    cvv: 4,
    groups: "amex",
    sample: "378282246310005",
    designs: designs("amex", [
      {
        id: "amex-green",
        name: "Green",
        bg: "linear-gradient(160deg, #1c9a56 0%, #0c5c32 52%, #063d22 100%)",
        color: "#f4fff8",
        muted: "rgb(244 255 248 / 0.72)",
        chip: "silver",
        mark: "light",
        pattern: "guilloche",
      },
      {
        id: "amex-gold",
        name: "Gold",
        bg: "linear-gradient(115deg, #f7e7c1 0%, #e6c56a 28%, #c4963a 55%, #f8efd4 78%, #b8892d 100%)",
        color: "#2a210f",
        muted: "rgb(42 33 15 / 0.68)",
        chip: "gold",
        mark: "dark",
        pattern: "brush",
        edge: "#fff6d8",
      },
      {
        id: "amex-platinum",
        name: "Platinum",
        bg: "linear-gradient(115deg, #fbfcfd 0%, #d9dee6 24%, #aeb6c2 50%, #f4f6f8 72%, #8e98a6 100%)",
        color: "#161b22",
        muted: "rgb(22 27 34 / 0.64)",
        chip: "silver",
        mark: "dark",
        pattern: "brush",
        edge: "#ffffff",
      },
      {
        id: "amex-blue",
        name: "Blue",
        bg: "linear-gradient(140deg, #062a78 0%, #0d4cb8 52%, #08357a 100%)",
        color: "#f5f8ff",
        muted: "rgb(245 248 255 / 0.72)",
        chip: "silver",
        mark: "light",
        pattern: "waves",
      },
      {
        id: "amex-centurion",
        name: "Centurion",
        bg: "linear-gradient(160deg, #2a2a2a 0%, #050505 42%, #161616 100%)",
        color: "#f3efe6",
        muted: "rgb(243 239 230 / 0.68)",
        chip: "gold",
        mark: "light",
        pattern: "carbon",
        edge: "#c9cdd4",
      },
    ]),
  },
  {
    id: "discover",
    name: "Discover",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "6011111111111117",
    designs: designs("discover", [
      {
        id: "disc-it",
        name: "it",
        bg: "linear-gradient(180deg, #ffffff 0%, #f3f4f6 100%)",
        color: "#1c1c1c",
        muted: "rgb(28 28 28 / 0.62)",
        chip: "gold",
        mark: "dark",
        pattern: "plain",
        edge: "#ff6000",
      },
      {
        id: "disc-chrome",
        name: "it Chrome",
        bg: "linear-gradient(120deg, #f5f6f7 0%, #c5c9ce 36%, #f8f8f8 58%, #9aa0a6 100%)",
        color: "#1a1a1a",
        muted: "rgb(26 26 26 / 0.64)",
        chip: "silver",
        mark: "dark",
        pattern: "brush",
        edge: "#ffffff",
      },
      {
        id: "disc-miles",
        name: "it Miles",
        bg: "linear-gradient(160deg, #1b2838 0%, #0c1218 62%, #1a120c 100%)",
        color: "#f8fafc",
        muted: "rgb(248 250 252 / 0.7)",
        chip: "silver",
        mark: "light",
        pattern: "carbon",
        edge: "#ff6000",
        holo: true,
      },
    ]),
  },
  {
    id: "unionpay",
    name: "UnionPay",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "6200000000000005",
    designs: designs("unionpay", [
      {
        id: "up-classic",
        name: "Classic",
        bg: "linear-gradient(135deg, #e2231a 0%, #b10f18 55%, #7a0b14 100%)",
        color: "#fff7f5",
        muted: "rgb(255 247 245 / 0.75)",
        chip: "gold",
        mark: "light",
        pattern: "waves",
        holo: true,
      },
      {
        id: "up-gold",
        name: "Gold",
        bg: "linear-gradient(128deg, #f8e7b8 0%, #d4af37 40%, #8a6228 100%)",
        color: "#2a1c0c",
        muted: "rgb(42 28 12 / 0.68)",
        chip: "gold",
        mark: "dark",
        pattern: "brush",
        edge: "#fff1c9",
      },
      {
        id: "up-diamond",
        name: "Diamond",
        bg: "linear-gradient(160deg, #1c1c1c 0%, #050505 100%)",
        color: "#f8fafc",
        muted: "rgb(248 250 252 / 0.7)",
        chip: "silver",
        mark: "light",
        pattern: "diamond",
        edge: "#d4af37",
        holo: true,
      },
    ]),
  },
  {
    id: "jcb",
    name: "JCB",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "3530111333300000",
    designs: designs("jcb", [
      {
        id: "jcb-standard",
        name: "Standard",
        bg: "linear-gradient(140deg, #0a2f66 0%, #123f86 58%, #0a274f 100%)",
        color: "#f5f8ff",
        muted: "rgb(245 248 255 / 0.72)",
        chip: "gold",
        mark: "light",
        pattern: "guilloche",
        holo: true,
      },
      {
        id: "jcb-gold",
        name: "Gold",
        bg: "linear-gradient(128deg, #f8e7b8 0%, #e0c16a 42%, #8d6b2f 100%)",
        color: "#241c0c",
        muted: "rgb(36 28 12 / 0.68)",
        chip: "gold",
        mark: "dark",
        pattern: "brush",
        edge: "#fff1c9",
      },
      {
        id: "jcb-platinum",
        name: "Platinum",
        bg: "linear-gradient(120deg, #f7f8fa 0%, #c5ced8 40%, #8b97a6 100%)",
        color: "#142033",
        muted: "rgb(20 32 51 / 0.65)",
        chip: "silver",
        mark: "dark",
        pattern: "brush",
        edge: "#ffffff",
      },
    ]),
  },
  {
    id: "diners",
    name: "Diners Club",
    pan: 14,
    cvv: 3,
    groups: "diners",
    sample: "30569309025904",
    designs: designs("diners", [
      {
        id: "diners-intl",
        name: "International",
        bg: "linear-gradient(140deg, #0e5ea3 0%, #082848 100%)",
        color: "#f5f8ff",
        muted: "rgb(245 248 255 / 0.72)",
        chip: "silver",
        mark: "light",
        pattern: "guilloche",
        holo: true,
      },
      {
        id: "diners-premier",
        name: "Premier",
        bg: "linear-gradient(160deg, #2a2a2a 0%, #0a0a0a 100%)",
        color: "#f3f0e8",
        muted: "rgb(243 240 232 / 0.7)",
        chip: "silver",
        mark: "light",
        pattern: "carbon",
        edge: "#d5dbe3",
        holo: true,
      },
    ]),
  },
  {
    id: "maestro",
    name: "Maestro",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "6759649826438453",
    designs: designs("maestro", [
      {
        id: "maestro-debit",
        name: "Debit",
        bg: "linear-gradient(160deg, #f7f9fc 0%, #d5e0ec 100%)",
        color: "#102033",
        muted: "rgb(16 32 51 / 0.65)",
        chip: "silver",
        mark: "dark",
        pattern: "plain",
        edge: "#0099df",
      },
    ]),
  },
  {
    id: "verve",
    name: "Verve",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "5060990000000008",
    designs: designs("verve", [
      {
        id: "verve-classic",
        name: "Classic",
        bg: "linear-gradient(140deg, #14a85a 0%, #067a3e 58%, #044e28 100%)",
        color: "#f4fff8",
        muted: "rgb(244 255 248 / 0.74)",
        chip: "gold",
        mark: "light",
        pattern: "waves",
        holo: true,
        band: "#f5c451",
      },
      {
        id: "verve-gold",
        name: "Gold",
        bg: "linear-gradient(135deg, #0c6a3c 0%, #d4af37 120%)",
        color: "#fffaf0",
        muted: "rgb(255 250 240 / 0.75)",
        chip: "gold",
        mark: "light",
        pattern: "brush",
        edge: "#f5c451",
        band: "#f5c451",
      },
    ]),
  },
  {
    id: "rupay",
    name: "RuPay",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "6522000000000006",
    designs: designs("rupay", [
      {
        id: "rupay-classic",
        name: "Classic",
        bg: "linear-gradient(145deg, #072a6b 0%, #0a3d8f 70%, #123f86 100%)",
        color: "#f8fafc",
        muted: "rgb(248 250 252 / 0.72)",
        chip: "gold",
        mark: "light",
        pattern: "waves",
        holo: true,
        band: "#f47920",
      },
      {
        id: "rupay-platinum",
        name: "Platinum",
        bg: "linear-gradient(120deg, #f7f8fa 0%, #c5ced8 42%, #8e98a6 100%)",
        color: "#142033",
        muted: "rgb(20 32 51 / 0.65)",
        chip: "silver",
        mark: "dark",
        pattern: "brush",
        edge: "#ffffff",
        band: "#f47920",
      },
    ]),
  },
  {
    id: "elo",
    name: "Elo",
    pan: 16,
    cvv: 3,
    groups: "quad",
    sample: "6363680000000007",
    designs: designs("elo", [
      {
        id: "elo-standard",
        name: "Elo",
        bg: "linear-gradient(145deg, #242424 0%, #050505 100%)",
        color: "#fffdf5",
        muted: "rgb(255 253 245 / 0.7)",
        chip: "gold",
        mark: "gold",
        pattern: "mesh",
        holo: true,
        band: "#ffe14a",
      },
      {
        id: "elo-nanquim",
        name: "Nanquim",
        bg: "linear-gradient(160deg, #2a241c 0%, #0a0a0a 52%, #14110c 100%)",
        color: "#f6efe2",
        muted: "rgb(246 239 226 / 0.68)",
        chip: "gold",
        mark: "gold",
        pattern: "carbon",
        edge: "#d4af37",
        band: "#d4af37",
      },
    ]),
  },
];

export function networkById(id: NetworkId) {
  return NETWORKS.find((network) => network.id === id) ?? NETWORKS[0];
}

export function designById(id: string) {
  return NETWORKS.flatMap((network) => network.designs).find((design) => design.id === id);
}

export function resolveDesign(designId?: string, networkLabel?: string) {
  if (designId) {
    const found = designById(designId);
    if (found) return found;
  }
  const label = networkLabel?.trim().toLowerCase();
  if (!label) return null;
  return NETWORKS.find((network) => network.name.toLowerCase() === label || network.id === label)?.designs[0] ?? null;
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function formatPan(value: string, groups: PanGroups, max: number) {
  const digits = digitsOnly(value).slice(0, max);
  if (groups === "amex") return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)].filter(Boolean).join(" ");
  if (groups === "diners") return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 14)].filter(Boolean).join(" ");
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function maskedPan(value: string, groups: PanGroups) {
  const last = (digitsOnly(value).slice(-4) || "••••").padStart(4, "•");
  if (groups === "amex") return `•••• •••••• •${last}`;
  if (groups === "diners") return `•••• •••••• ${last}`;
  return `•••• •••• •••• ${last}`;
}

export function facePan(value: string, groups: PanGroups, max: number, masked: boolean) {
  if (!masked) {
    const formatted = formatPan(value, groups, max);
    if (formatted) return formatted;
    if (groups === "amex") return "•••• •••••• •••••";
    if (groups === "diners") return "•••• •••••• ••••";
    return "•••• •••• •••• ••••";
  }
  return maskedPan(value, groups);
}

export function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length < 3) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

export function expiryOk(value: string) {
  const digits = digitsOnly(value);
  if (digits.length !== 4) return false;
  const month = Number(digits.slice(0, 2));
  return month >= 1 && month <= 12;
}
