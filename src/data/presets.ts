/** Supported palette color scheme modes. */
export type ThemeMode = "light" | "dark";

/** Target WCAG conformance level for contrast validation. */
export type ContrastLevel = "AA" | "AAA";

/** Ordered list of all 17 semantic color token identifiers. */
export const TOKEN_KEYS = [
  "background",
  "surface",
  "surfaceMuted",
  "foreground",
  "foregroundMuted",
  "primary",
  "primaryForeground",
  "secondary",
  "secondaryForeground",
  "border",
  "focusRing",
  "success",
  "successForeground",
  "warning",
  "warningForeground",
  "danger",
  "dangerForeground",
] as const;

/** Union of valid semantic color token keys. */
export type TokenKey = (typeof TOKEN_KEYS)[number];

/** Complete map of hex color values for every semantic token in a single theme. */
export type SemanticTokens = Record<TokenKey, string>;

/** UI grouping for organizing semantic tokens in the editor. */
export type TokenGroup = "surfaces" | "text" | "brand" | "chrome" | "status";

/** Descriptive metadata for rendering a semantic token control. */
export interface TokenMetadata {
  key: TokenKey;
  label: string;
  group: TokenGroup;
  description: string;
}

/** 1-to-1 metadata entries corresponding to `TOKEN_KEYS`. */
export const TOKEN_METADATA: ReadonlyArray<TokenMetadata> = [
  { key: "background", label: "Background", group: "surfaces", description: "Main page canvas" },
  { key: "surface", label: "Surface", group: "surfaces", description: "Card and panel container" },
  { key: "surfaceMuted", label: "Muted surface", group: "surfaces", description: "Subtle inset block" },
  { key: "foreground", label: "Foreground", group: "text", description: "Primary reading ink" },
  { key: "foregroundMuted", label: "Muted text", group: "text", description: "Secondary metadata copy" },
  { key: "primary", label: "Primary", group: "brand", description: "Primary button and link accent" },
  { key: "primaryForeground", label: "Primary text", group: "brand", description: "Label inside primary button" },
  { key: "secondary", label: "Secondary", group: "brand", description: "Secondary control surface" },
  { key: "secondaryForeground", label: "Secondary text", group: "brand", description: "Label inside secondary control" },
  { key: "border", label: "Border", group: "chrome", description: "Input and card boundaries" },
  { key: "focusRing", label: "Focus ring", group: "chrome", description: "Keyboard focus outline" },
  { key: "success", label: "Success", group: "status", description: "Positive confirmation fill" },
  { key: "successForeground", label: "Success text", group: "status", description: "Text on success fill" },
  { key: "warning", label: "Warning", group: "status", description: "Caution banner fill" },
  { key: "warningForeground", label: "Warning text", group: "status", description: "Text on warning fill" },
  { key: "danger", label: "Danger", group: "status", description: "Destructive or error fill" },
  { key: "dangerForeground", label: "Danger text", group: "status", description: "Text on danger fill" },
];

/** Specification for a functional foreground/background contrast relationship. */
export interface ContrastPairSpec {
  id: string;
  label: string;
  foreground: TokenKey;
  background: TokenKey;
  category: "text" | "ui";
  aaMinRatio: number;
  aaaMinRatio: number;
}

/** All 16 functional contrast relationships checked per theme mode. */
export const CONTRAST_PAIRS: ReadonlyArray<ContrastPairSpec> = [
  { id: "fg-bg", label: "Body text on background", foreground: "foreground", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-surface", label: "Card text on surface", foreground: "foreground", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-muted-bg", label: "Muted text on background", foreground: "foregroundMuted", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-muted-surface", label: "Muted text on surface", foreground: "foregroundMuted", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-surface-muted", label: "Body text on muted surface", foreground: "foreground", background: "surfaceMuted", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-fg-fill", label: "Primary button text", foreground: "primaryForeground", background: "primary", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "secondary-fg-fill", label: "Secondary button text", foreground: "secondaryForeground", background: "secondary", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-on-bg", label: "Primary link on background", foreground: "primary", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-on-surface", label: "Primary link on surface", foreground: "primary", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "border-on-bg", label: "Border on background", foreground: "border", background: "background", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "border-on-surface", label: "Input border on surface", foreground: "border", background: "surface", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "focus-on-bg", label: "Focus ring on background", foreground: "focusRing", background: "background", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "focus-on-surface", label: "Focus ring on surface", foreground: "focusRing", background: "surface", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "success-fg-fill", label: "Success status text", foreground: "successForeground", background: "success", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "warning-fg-fill", label: "Warning status text", foreground: "warningForeground", background: "warning", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "danger-fg-fill", label: "Danger status text", foreground: "dangerForeground", background: "danger", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
];

/** Curated light/dark token preset definition. */
export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  tokens: Record<ThemeMode, SemanticTokens>;
}

/** Built-in accessible semantic palette presets verified against WCAG 2.2 AA in light and dark modes. */
export const PRESETS: ReadonlyArray<PresetDefinition> = [
  {
    id: "editorial-paper",
    name: "Editorial Paper",
    description: "Warm paper surfaces with deep zinc ink and cobalt blue actions",
    tokens: {
      light: {
        background: "#FAF8F5",
        surface: "#FFFFFF",
        surfaceMuted: "#EFECE6",
        foreground: "#18181B",
        foregroundMuted: "#52525B",
        primary: "#1D4ED8",
        primaryForeground: "#FFFFFF",
        secondary: "#E4E4E7",
        secondaryForeground: "#18181B",
        border: "#8E8E98",
        focusRing: "#1D4ED8",
        success: "#15803D",
        successForeground: "#FFFFFF",
        warning: "#B45309",
        warningForeground: "#FFFFFF",
        danger: "#B91C1C",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#141413",
        surface: "#1E1E1C",
        surfaceMuted: "#2A2A27",
        foreground: "#F4F1EA",
        foregroundMuted: "#B8B5AD",
        primary: "#60A5FA",
        primaryForeground: "#0B1220",
        secondary: "#32322E",
        secondaryForeground: "#F4F1EA",
        border: "#76766E",
        focusRing: "#93C5FD",
        success: "#4ADE80",
        successForeground: "#052E16",
        warning: "#FBBF24",
        warningForeground: "#1C1003",
        danger: "#F87171",
        dangerForeground: "#1F0707",
      },
    },
  },
  {
    id: "terminal-slate",
    name: "Terminal Slate",
    description: "Crisp neutral slate with high-visibility emerald accents",
    tokens: {
      light: {
        background: "#F4F4F5",
        surface: "#FFFFFF",
        surfaceMuted: "#E4E4E7",
        foreground: "#09090B",
        foregroundMuted: "#4B4B53",
        primary: "#047857",
        primaryForeground: "#FFFFFF",
        secondary: "#D4D4D8",
        secondaryForeground: "#09090B",
        border: "#7E7E87",
        focusRing: "#047857",
        success: "#047857",
        successForeground: "#FFFFFF",
        warning: "#A16207",
        warningForeground: "#FFFFFF",
        danger: "#BE123C",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#09090B",
        surface: "#131316",
        surfaceMuted: "#1E1E24",
        foreground: "#FAFAFA",
        foregroundMuted: "#A1A1AA",
        primary: "#34D399",
        primaryForeground: "#022C22",
        secondary: "#27272A",
        secondaryForeground: "#FAFAFA",
        border: "#686873",
        focusRing: "#6EE7B7",
        success: "#34D399",
        successForeground: "#022C22",
        warning: "#FACC15",
        warningForeground: "#1A1402",
        danger: "#FB7185",
        dangerForeground: "#22050B",
      },
    },
  },
  {
    id: "warm-harbor",
    name: "Warm Harbor",
    description: "Coastal sand and deep navy paired with teal and amber tokens",
    tokens: {
      light: {
        background: "#F6F3EC",
        surface: "#FFFDF9",
        surfaceMuted: "#EAE3D5",
        foreground: "#102A43",
        foregroundMuted: "#486581",
        primary: "#0F528A",
        primaryForeground: "#FFFFFF",
        secondary: "#D9E2EC",
        secondaryForeground: "#102A43",
        border: "#728397",
        focusRing: "#0F528A",
        success: "#0E7490",
        successForeground: "#FFFFFF",
        warning: "#9A3412",
        warningForeground: "#FFFFFF",
        danger: "#9F1239",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#0B192C",
        surface: "#12263F",
        surfaceMuted: "#1B3554",
        foreground: "#F0F4F8",
        foregroundMuted: "#BCCCDC",
        primary: "#63B3ED",
        primaryForeground: "#081C30",
        secondary: "#243B53",
        secondaryForeground: "#F0F4F8",
        border: "#627D98",
        focusRing: "#90CDF4",
        success: "#2DD4BF",
        successForeground: "#042F2E",
        warning: "#F59E0B",
        warningForeground: "#1E1102",
        danger: "#FDA4AF",
        dangerForeground: "#2B060F",
      },
    },
  },
];

/** Default preset loaded on initial workspace initialization. */
export const DEFAULT_PRESET: PresetDefinition = PRESETS[0];
