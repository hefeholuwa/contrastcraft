import { TOKEN_KEYS, type SemanticTokens, type ThemeMode, type TokenKey } from "../data/presets";
import { computeTypeScale, type TypographyConfig } from "./typography";

function toKebabCase(key: TokenKey): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function exportCssVariables(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);
  const lightVars = TOKEN_KEYS.map(
    (k) => `  --cc-${toKebabCase(k)}: ${tokens.light[k]};`
  ).join("\n");
  const darkVars = TOKEN_KEYS.map(
    (k) => `  --cc-${toKebabCase(k)}: ${tokens.dark[k]};`
  ).join("\n");
  const typeVars = scale.map((s) => `  --text-${s.name}: ${s.clampCss};`).join("\n");

  return [
    ":root {",
    lightVars,
    typeVars,
    `  --measure-prose: ${typography.measureCh}ch;`,
    "}",
    "",
    '[data-theme="dark"] {',
    darkVars,
    "}",
  ].join("\n");
}

export function exportTailwindV4Theme(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);
  const lightThemeVars = TOKEN_KEYS.map(
    (k) => `  --color-${toKebabCase(k)}: ${tokens.light[k]};`
  ).join("\n");
  const typeThemeVars = scale.map((s) => `  --text-${s.name}: ${s.clampCss};`).join("\n");
  const darkOverrides = TOKEN_KEYS.map(
    (k) => `  --color-${toKebabCase(k)}: ${tokens.dark[k]};`
  ).join("\n");

  return [
    "@theme {",
    lightThemeVars,
    typeThemeVars,
    `  --spacing-prose-measure: ${typography.measureCh}ch;`,
    "}",
    "",
    '[data-theme="dark"] {',
    darkOverrides,
    "}",
  ].join("\n");
}

export function exportDesignTokensJson(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);

  const mapTheme = (themeTokens: SemanticTokens) => {
    const out: Record<string, { $type: "color"; $value: string }> = {};
    for (const key of TOKEN_KEYS) {
      out[key] = { $type: "color", $value: themeTokens[key] };
    }
    return out;
  };

  const typographyObj: Record<string, { $type: "dimension"; $value: string }> = {};
  for (const step of scale) {
    typographyObj[step.name] = { $type: "dimension", $value: step.clampCss };
  }
  typographyObj.measure = { $type: "dimension", $value: `${typography.measureCh}ch` };

  return JSON.stringify(
    {
      light: mapTheme(tokens.light),
      dark: mapTheme(tokens.dark),
      typography: typographyObj,
    },
    null,
    2
  );
}
