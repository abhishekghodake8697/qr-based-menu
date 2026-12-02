import type { ThemeConfig } from "@/types";

export const DEFAULT_THEME: ThemeConfig = {
  primaryColor: "#4A1E19",
  secondaryColor: "#F5EBDD",
  accentColor: "#D9822B",
  backgroundColor: "#FCF8F2",
};

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  theme: ThemeConfig;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "spiced-espresso",
    name: "Spiced Espresso & Saffron",
    subtitle: "Warm cafe espresso & Punjabi saffron",
    theme: {
      primaryColor: "#4A1E19",
      secondaryColor: "#F5EBDD",
      accentColor: "#D9822B",
      backgroundColor: "#FCF8F2",
    },
  },
  {
    id: "royal-emerald",
    name: "Heritage Forest & Gold",
    subtitle: "Deep botanical green & marigold",
    theme: {
      primaryColor: "#1B4332",
      secondaryColor: "#EFE9DC",
      accentColor: "#C88A2B",
      backgroundColor: "#FBF8F1",
    },
  },
  {
    id: "tandoori-terracotta",
    name: "Tandoori Clay & Honey",
    subtitle: "Earthy terracotta & warm amber",
    theme: {
      primaryColor: "#8C331E",
      secondaryColor: "#F7EAE1",
      accentColor: "#D97706",
      backgroundColor: "#FFF9F5",
    },
  },
  {
    id: "midnight-chai",
    name: "Midnight Roast & Copper",
    subtitle: "Deep slate charcoal & copper spice",
    theme: {
      primaryColor: "#1F2937",
      secondaryColor: "#ECEFF3",
      accentColor: "#C26D2D",
      backgroundColor: "#F9FAFB",
    },
  },
  {
    id: "rosewood-cardamom",
    name: "Plum Masala & Gold",
    subtitle: "Velvet plum & toasted cardamom",
    theme: {
      primaryColor: "#581C3E",
      secondaryColor: "#F6EAF0",
      accentColor: "#D48C2A",
      backgroundColor: "#FDF9FB",
    },
  },
];

export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return null;
}

export function resolveTheme(theme?: Partial<ThemeConfig> | null): ThemeConfig {
  return {
    primaryColor:
      normalizeHexColor(theme?.primaryColor) || DEFAULT_THEME.primaryColor,
    secondaryColor:
      normalizeHexColor(theme?.secondaryColor) || DEFAULT_THEME.secondaryColor,
    accentColor:
      normalizeHexColor(theme?.accentColor) || DEFAULT_THEME.accentColor,
    backgroundColor:
      normalizeHexColor(theme?.backgroundColor) ||
      DEFAULT_THEME.backgroundColor,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function mixHex(hexA: string, hexB: string, weightA: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const wB = 1 - weightA;
  return rgbToHex(r1 * weightA + r2 * wB, g1 * weightA + g2 * wB, b1 * weightA + b2 * wB);
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastText(hex: string): string {
  return getRelativeLuminance(hex) > 0.42 ? "#1F1714" : "#FFFFFF";
}

export function computeThemeCssVariables(
  input?: Partial<ThemeConfig> | null
): Record<string, string> {
  const t = resolveTheme(input);
  const bgLuminance = getRelativeLuminance(t.backgroundColor);
  const isDarkBg = bgLuminance <= 0.35;

  const foreground = isDarkBg
    ? "#FAF6F0"
    : mixHex(t.primaryColor, "#1E1612", 0.25);

  const muted = isDarkBg
    ? mixHex("#FAF6F0", t.backgroundColor, 0.72)
    : mixHex(foreground, t.backgroundColor, 0.68);

  const mutedForeground = isDarkBg
    ? mixHex("#FAF6F0", t.backgroundColor, 0.58)
    : mixHex(foreground, t.backgroundColor, 0.58);

  const card = isDarkBg
    ? mixHex("#FFFFFF", t.backgroundColor, 0.08)
    : "#FFFFFF";

  const border = isDarkBg
    ? mixHex("#FFFFFF", t.backgroundColor, 0.16)
    : mixHex(t.primaryColor, t.backgroundColor, 0.16);

  return {
    "--primary": t.primaryColor,
    "--primary-foreground": getContrastText(t.primaryColor),
    "--secondary": t.secondaryColor,
    "--secondary-foreground": getContrastText(t.secondaryColor),
    "--tertiary": t.accentColor,
    "--tertiary-foreground": getContrastText(t.accentColor),
    "--background": t.backgroundColor,
    "--foreground": foreground,
    "--muted": muted,
    "--muted-foreground": mutedForeground,
    "--card": card,
    "--border": border,
    "--veg": "#16803C",
    "--danger": "#B83B3B",
  };
}

export function buildThemeStyleText(
  input?: Partial<ThemeConfig> | null
): string {
  const vars = computeThemeCssVariables(input);
  const declarations = Object.entries(vars)
    .map(([k, v]) => `${k}: ${v};`)
    .join(" ");
  return `:root { ${declarations} }`;
}
