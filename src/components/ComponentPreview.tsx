import { useState, type CSSProperties } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { SemanticTokens, ThemeMode } from "@/data/presets";
import { CVD_MODES, simulateCvd, type CvdMode } from "@/engine/cvd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ComponentPreview({
  activeTheme,
  tokens,
  cvdMode,
  onSetCvdMode,
}: {
  activeTheme: ThemeMode;
  tokens: SemanticTokens;
  cvdMode: CvdMode;
  onSetCvdMode: (mode: CvdMode) => void;
}) {
  const [viewportWidth, setViewportWidth] = useState<"375px" | "768px" | "100%">("100%");
  const [forceFocusRing, setForceFocusRing] = useState(false);

  const sim = (hex: string) => simulateCvd(hex, cvdMode);

  const previewStyle = {
    backgroundColor: sim(tokens.background),
    color: sim(tokens.foreground),
    borderColor: sim(tokens.border),
    maxWidth: viewportWidth,
  } as CSSProperties;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Component preview ({activeTheme})</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="cvd-select" className="text-xs font-medium text-[var(--ui-text-muted)]">
              Vision filter
            </label>
            <select
              id="cvd-select"
              value={cvdMode}
              onChange={(e) => onSetCvdMode(e.target.value as CvdMode)}
              className="h-8 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-text)]"
            >
              {CVD_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <div
              role="radiogroup"
              aria-label="Preview viewport width"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              {(["375px", "768px", "100%"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  role="radio"
                  aria-checked={viewportWidth === w}
                  onClick={() => setViewportWidth(w)}
                  className={`rounded px-2 py-1 text-xs font-medium cursor-pointer ${
                    viewportWidth === w
                      ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                      : "text-[var(--ui-text-muted)]"
                  }`}
                >
                  {w === "100%" ? "Full" : w}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="bg-[var(--ui-surface-subtle)]">
        <div
          className="mx-auto rounded-lg border p-5 transition-[max-width] duration-200"
          style={previewStyle}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div
              className="rounded-lg border p-4 flex flex-col gap-3"
              style={{
                backgroundColor: sim(tokens.surface),
                borderColor: sim(tokens.border),
              }}
            >
              <h3 className="text-base font-semibold" style={{ color: sim(tokens.foreground) }}>
                Interactive controls
              </h3>
              <p className="text-sm" style={{ color: sim(tokens.foregroundMuted) }}>
                Preview buttons, links, and focus outlines against your active surface tokens.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="rounded-md px-3.5 py-2 text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: sim(tokens.primary),
                    color: sim(tokens.primaryForeground),
                    outline: forceFocusRing ? `2px solid ${sim(tokens.focusRing)}` : undefined,
                    outlineOffset: forceFocusRing ? "2px" : undefined,
                  }}
                >
                  Primary action
                </button>
                <button
                  type="button"
                  className="rounded-md border px-3.5 py-2 text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: sim(tokens.secondary),
                    color: sim(tokens.secondaryForeground),
                    borderColor: sim(tokens.border),
                  }}
                >
                  Secondary
                </button>
                <a
                  href="#preview-link"
                  onClick={(e) => e.preventDefault()}
                  className="text-sm font-medium underline underline-offset-4"
                  style={{ color: sim(tokens.primary) }}
                >
                  Inline link
                </a>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceFocusRing}
                  onChange={(e) => setForceFocusRing(e.target.checked)}
                />
                Show focus ring preview on primary button
              </label>
            </div>

            <div
              className="rounded-lg border p-4 flex flex-col gap-3"
              style={{
                backgroundColor: sim(tokens.surface),
                borderColor: sim(tokens.border),
              }}
            >
              <h3 className="text-base font-semibold" style={{ color: sim(tokens.foreground) }}>
                Form and status states
              </h3>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="preview-email"
                  className="text-xs font-medium"
                  style={{ color: sim(tokens.foreground) }}
                >
                  Account email
                </label>
                <input
                  id="preview-email"
                  type="email"
                  readOnly
                  value="design@example.org"
                  className="h-9 rounded-md border px-3 text-sm"
                  style={{
                    backgroundColor: sim(tokens.surfaceMuted),
                    color: sim(tokens.foreground),
                    borderColor: sim(tokens.border),
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.success),
                    color: sim(tokens.successForeground),
                  }}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Saved palette passes WCAG contrast
                </div>
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.warning),
                    color: sim(tokens.warningForeground),
                  }}
                >
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Warning notice keeps crisp label readability
                </div>
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.danger),
                    color: sim(tokens.dangerForeground),
                  }}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Validation error requires explicit icon and text
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
