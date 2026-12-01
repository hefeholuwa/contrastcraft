import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Wand2 } from "lucide-react";
import {
  CONTRAST_PAIRS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
  type TokenKey,
} from "@/data/presets";
import { evaluateContrast } from "@/engine/contrast";
import { solveSmartFix, type AdjustableSide } from "@/engine/solver";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function countPassing(tokens: SemanticTokens, level: ContrastLevel): number {
  let pass = 0;
  for (const pair of CONTRAST_PAIRS) {
    const target = level === "AAA" ? pair.aaaMinRatio : pair.aaMinRatio;
    const metrics = evaluateContrast(tokens[pair.foreground], tokens[pair.background]);
    if (metrics.ratio >= target) pass++;
  }
  return pass;
}

export function ContrastMatrix({
  activeTheme,
  targetLevel,
  tokensByTheme,
  statusNotice,
  onSetTargetLevel,
  onApplySmartFix,
}: {
  activeTheme: ThemeMode;
  targetLevel: ContrastLevel;
  tokensByTheme: Record<ThemeMode, SemanticTokens>;
  statusNotice: string | null;
  onSetTargetLevel: (level: ContrastLevel) => void;
  onApplySmartFix: (key: TokenKey, hex: string, note: string) => void;
}) {
  const [filterMode, setFilterMode] = useState<"all" | "failing">("all");
  const activeTokens = tokensByTheme[activeTheme];

  const lightPassing = useMemo(
    () => countPassing(tokensByTheme.light, targetLevel),
    [tokensByTheme.light, targetLevel]
  );
  const darkPassing = useMemo(
    () => countPassing(tokensByTheme.dark, targetLevel),
    [tokensByTheme.dark, targetLevel]
  );

  const rows = useMemo(() => {
    return CONTRAST_PAIRS.map((pair) => {
      const fgHex = activeTokens[pair.foreground];
      const bgHex = activeTokens[pair.background];
      const metrics = evaluateContrast(fgHex, bgHex);
      const targetRatio = targetLevel === "AAA" ? pair.aaaMinRatio : pair.aaMinRatio;
      const passes = metrics.ratio >= targetRatio;
      return { pair, fgHex, bgHex, metrics, targetRatio, passes };
    }).filter((row) => (filterMode === "all" ? true : !row.passes));
  }, [activeTokens, filterMode, targetLevel]);

  const handleFix = (
    pairLabel: string,
    fgKey: TokenKey,
    bgKey: TokenKey,
    fgHex: string,
    bgHex: string,
    side: AdjustableSide,
    targetRatio: number
  ) => {
    const result = solveSmartFix(fgHex, bgHex, side, targetRatio);
    const keyToUpdate = side === "foreground" ? fgKey : bgKey;
    const status = result.reachedTarget
      ? `Adjusted ${keyToUpdate} to ${result.hex} (${result.ratio.toFixed(2)}:1) for ${pairLabel}.`
      : `Best reachable endpoint for ${keyToUpdate} is ${result.hex} (${result.ratio.toFixed(2)}:1, below ${targetRatio}:1 target).`;
    onApplySmartFix(keyToUpdate, result.hex, status);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Contrast matrix ({activeTheme})</CardTitle>
            <p className="text-sm text-[var(--ui-text-muted)] tabular-nums">
              Light theme: {lightPassing} / {CONTRAST_PAIRS.length} passing. Dark theme: {darkPassing} /{" "}
              {CONTRAST_PAIRS.length} passing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Target level"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              {(["AA", "AAA"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  role="radio"
                  aria-checked={targetLevel === lvl}
                  onClick={() => onSetTargetLevel(lvl)}
                  className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    targetLevel === lvl
                      ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                      : "text-[var(--ui-text-muted)]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div
              role="radiogroup"
              aria-label="Pair filter"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === "all"}
                onClick={() => setFilterMode("all")}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  filterMode === "all"
                    ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                    : "text-[var(--ui-text-muted)]"
                }`}
              >
                All pairs
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === "failing"}
                onClick={() => setFilterMode("failing")}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  filterMode === "failing"
                    ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                    : "text-[var(--ui-text-muted)]"
                }`}
              >
                Failing only
              </button>
            </div>
          </div>
        </div>
        {statusNotice && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--ui-accent)] pt-1">
            {statusNotice}
          </p>
        )}
      </CardHeader>

      <CardContent className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-[var(--ui-text-muted)]">
            All {CONTRAST_PAIRS.length} pairs pass the {targetLevel} target in {activeTheme} mode.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] text-xs font-semibold text-[var(--ui-text-muted)]">
                <th scope="col" className="px-4 py-2.5">Pair</th>
                <th scope="col" className="px-3 py-2.5">Swatches</th>
                <th scope="col" className="px-3 py-2.5">WCAG</th>
                <th scope="col" className="px-3 py-2.5">APCA Lc</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right">Smart Fix</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ pair, fgHex, bgHex, metrics, targetRatio, passes }) => (
                <tr key={pair.id} className="border-b border-[var(--ui-border)] last:border-b-0">
                  <th scope="row" className="px-4 py-2.5 font-medium text-[var(--ui-text)]">
                    <div>{pair.label}</div>
                    <div className="font-mono text-xs font-normal text-[var(--ui-text-muted)]">
                      {pair.foreground} on {pair.background}
                    </div>
                  </th>
                  <td className="px-3 py-2.5">
                    <span
                      className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs"
                      style={{
                        color: fgHex,
                        backgroundColor: bgHex,
                        borderColor: "var(--ui-border)",
                      }}
                    >
                      Aa
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums">
                    {metrics.ratio.toFixed(2)}:1
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-[var(--ui-text-muted)]">
                    {metrics.apcaLc > 0 ? `+${metrics.apcaLc}` : metrics.apcaLc}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                        passes
                          ? "bg-[#DCFCE7] text-[#14532D]"
                          : "bg-[#FEE2E2] text-[#7F1D1D]"
                      }`}
                    >
                      {passes ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {passes ? `Pass ${metrics.wcagLevel}` : `Fail (${targetRatio}:1)`}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {!passes ? (
                      <div className="inline-flex gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleFix(
                              pair.label,
                              pair.foreground,
                              pair.background,
                              fgHex,
                              bgHex,
                              "foreground",
                              targetRatio
                            )
                          }
                        >
                          <Wand2 className="h-3 w-3" aria-hidden="true" />
                          Fix FG
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleFix(
                              pair.label,
                              pair.foreground,
                              pair.background,
                              fgHex,
                              bgHex,
                              "background",
                              targetRatio
                            )
                          }
                        >
                          Fix BG
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--ui-text-muted)]">Compliant</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
