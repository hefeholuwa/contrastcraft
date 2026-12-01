import {
  DEFAULT_PRESET,
  TOKEN_KEYS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
} from "../data/presets";
import type { CvdMode } from "./cvd";
import {
  DEFAULT_TYPOGRAPHY,
  TYPOGRAPHY_BOUNDS,
  type TypographyConfig,
} from "./typography";

export interface WorkspaceState {
  activePresetId: string;
  activeTheme: ThemeMode;
  targetLevel: ContrastLevel;
  cvdMode: CvdMode;
  tokens: Record<ThemeMode, SemanticTokens>;
  typography: TypographyConfig;
}

export interface UrlDecodeResult {
  state: WorkspaceState;
  warning: string | null;
}

const VALID_HEX_RE = /^#[0-9A-F]{6}$/i;
const VALID_CVD: ReadonlySet<string> = new Set([
  "none",
  "deuteranopia",
  "protanopia",
  "tritanopia",
  "grayscale",
]);

export function createDefaultWorkspaceState(): WorkspaceState {
  return {
    activePresetId: DEFAULT_PRESET.id,
    activeTheme: "light",
    targetLevel: "AA",
    cvdMode: "none",
    tokens: {
      light: { ...DEFAULT_PRESET.tokens.light },
      dark: { ...DEFAULT_PRESET.tokens.dark },
    },
    typography: { ...DEFAULT_TYPOGRAPHY },
  };
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (encoded.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeWorkspaceHash(state: WorkspaceState): string {
  const payload = { v: 1, ...state };
  return `#s=${toBase64Url(JSON.stringify(payload))}`;
}

function validateThemeTokens(raw: unknown): SemanticTokens | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const out = {} as SemanticTokens;
  for (const key of TOKEN_KEYS) {
    const val = obj[key];
    if (typeof val !== "string" || !VALID_HEX_RE.test(val)) {
      return null;
    }
    out[key] = val.toUpperCase();
  }
  return out;
}

function inRange(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function validateTypography(raw: unknown): TypographyConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  if (
    !inRange(t.minBasePx, TYPOGRAPHY_BOUNDS.minBasePx.min, TYPOGRAPHY_BOUNDS.minBasePx.max) ||
    !inRange(t.maxBasePx, TYPOGRAPHY_BOUNDS.maxBasePx.min, TYPOGRAPHY_BOUNDS.maxBasePx.max) ||
    !inRange(t.minRatio, TYPOGRAPHY_BOUNDS.minRatio.min, TYPOGRAPHY_BOUNDS.minRatio.max) ||
    !inRange(t.maxRatio, TYPOGRAPHY_BOUNDS.maxRatio.min, TYPOGRAPHY_BOUNDS.maxRatio.max) ||
    !inRange(t.minViewportPx, TYPOGRAPHY_BOUNDS.minViewportPx.min, TYPOGRAPHY_BOUNDS.minViewportPx.max) ||
    !inRange(t.maxViewportPx, TYPOGRAPHY_BOUNDS.maxViewportPx.min, TYPOGRAPHY_BOUNDS.maxViewportPx.max) ||
    !inRange(t.measureCh, TYPOGRAPHY_BOUNDS.measureCh.min, TYPOGRAPHY_BOUNDS.measureCh.max)
  ) {
    return null;
  }
  if (t.maxViewportPx <= t.minViewportPx || t.maxBasePx < t.minBasePx) {
    return null;
  }
  return {
    minBasePx: t.minBasePx,
    maxBasePx: t.maxBasePx,
    minRatio: t.minRatio,
    maxRatio: t.maxRatio,
    minViewportPx: t.minViewportPx,
    maxViewportPx: t.maxViewportPx,
    measureCh: t.measureCh,
  };
}

export function decodeWorkspaceHash(hash: string): UrlDecodeResult {
  const trimmed = hash.trim();
  if (!trimmed || trimmed === "#") {
    return { state: createDefaultWorkspaceState(), warning: null };
  }
  if (!trimmed.startsWith("#s=")) {
    return {
      state: createDefaultWorkspaceState(),
      warning: "Unrecognized share link format; loaded the default Editorial Paper preset.",
    };
  }

  try {
    const rawJson = fromBase64Url(trimmed.slice(3));
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;

    if (parsed.v !== 1) {
      return {
        state: createDefaultWorkspaceState(),
        warning: "Unsupported share link version; loaded the default Editorial Paper preset.",
      };
    }

    const activeTheme = parsed.activeTheme === "light" || parsed.activeTheme === "dark"
      ? parsed.activeTheme
      : null;
    const targetLevel = parsed.targetLevel === "AA" || parsed.targetLevel === "AAA"
      ? parsed.targetLevel
      : null;
    const cvdMode = typeof parsed.cvdMode === "string" && VALID_CVD.has(parsed.cvdMode)
      ? (parsed.cvdMode as CvdMode)
      : null;

    const rawTokens = parsed.tokens as Record<string, unknown> | undefined;
    const light = validateThemeTokens(rawTokens?.light);
    const dark = validateThemeTokens(rawTokens?.dark);
    const typography = validateTypography(parsed.typography);

    if (!activeTheme || !targetLevel || !cvdMode || !light || !dark || !typography) {
      return {
        state: createDefaultWorkspaceState(),
        warning: "Share link contained invalid palette values; loaded the default Editorial Paper preset.",
      };
    }

    const activePresetId =
      typeof parsed.activePresetId === "string" && parsed.activePresetId.length > 0
        ? parsed.activePresetId
        : "custom";

    return {
      state: {
        activePresetId,
        activeTheme,
        targetLevel,
        cvdMode,
        tokens: { light, dark },
        typography,
      },
      warning: null,
    };
  } catch {
    return {
      state: createDefaultWorkspaceState(),
      warning: "Could not decode share link; loaded the default Editorial Paper preset.",
    };
  }
}
