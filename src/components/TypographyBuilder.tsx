import {
  assessMeasure,
  computeTypeScale,
  TYPOGRAPHY_BOUNDS,
  type TypographyConfig,
} from "@/engine/typography";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";

export function TypographyBuilder({
  typography,
  onUpdate,
}: {
  typography: TypographyConfig;
  onUpdate: (patch: Partial<TypographyConfig>) => void;
}) {
  const steps = computeTypeScale(typography);
  const measureInfo = assessMeasure(typography.measureCh);
  const h1Step = steps.find((s) => s.name === "2xl")!;
  const bodyStep = steps.find((s) => s.name === "base")!;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Fluid scale parameters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Slider
            label="Min base size"
            value={typography.minBasePx}
            min={TYPOGRAPHY_BOUNDS.minBasePx.min}
            max={TYPOGRAPHY_BOUNDS.minBasePx.max}
            unit="px"
            onChange={(minBasePx) => onUpdate({ minBasePx })}
          />
          <Slider
            label="Max base size"
            value={typography.maxBasePx}
            min={TYPOGRAPHY_BOUNDS.maxBasePx.min}
            max={TYPOGRAPHY_BOUNDS.maxBasePx.max}
            unit="px"
            onChange={(maxBasePx) => onUpdate({ maxBasePx })}
          />
          <Slider
            label="Min scale ratio"
            value={typography.minRatio}
            min={TYPOGRAPHY_BOUNDS.minRatio.min}
            max={TYPOGRAPHY_BOUNDS.minRatio.max}
            step={0.025}
            onChange={(minRatio) => onUpdate({ minRatio })}
          />
          <Slider
            label="Max scale ratio"
            value={typography.maxRatio}
            min={TYPOGRAPHY_BOUNDS.maxRatio.min}
            max={TYPOGRAPHY_BOUNDS.maxRatio.max}
            step={0.025}
            onChange={(maxRatio) => onUpdate({ maxRatio })}
          />
          <Slider
            label="Min viewport"
            value={typography.minViewportPx}
            min={TYPOGRAPHY_BOUNDS.minViewportPx.min}
            max={TYPOGRAPHY_BOUNDS.minViewportPx.max}
            step={5}
            unit="px"
            onChange={(minViewportPx) => onUpdate({ minViewportPx })}
          />
          <Slider
            label="Max viewport"
            value={typography.maxViewportPx}
            min={TYPOGRAPHY_BOUNDS.maxViewportPx.min}
            max={TYPOGRAPHY_BOUNDS.maxViewportPx.max}
            step={10}
            unit="px"
            onChange={(maxViewportPx) => onUpdate({ maxViewportPx })}
          />
          <Slider
            label="Prose measure"
            value={typography.measureCh}
            min={TYPOGRAPHY_BOUNDS.measureCh.min}
            max={TYPOGRAPHY_BOUNDS.measureCh.max}
            unit="ch"
            onChange={(measureCh) => onUpdate({ measureCh })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Live measure and scale preview</CardTitle>
          <p
            className={`text-sm font-medium ${
              measureInfo.status === "optimal" ? "text-[#15803D]" : "text-[#B45309]"
            }`}
          >
            {measureInfo.label}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <article
            className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4"
            style={{ maxWidth: `${typography.measureCh}ch` }}
          >
            <h3 className="font-bold tracking-tight mb-2" style={{ fontSize: `${h1Step.maxPx}px` }}>
              Readable hierarchy across viewports
            </h3>
            <p style={{ fontSize: `${bodyStep.maxPx}px` }}>
              Good line length keeps readers anchored across long technical pages without horizontal
              eye strain or awkward wrapping. Adjust the measure slider to test narrow and wide
              reading bounds in real time.
            </p>
          </article>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--ui-border)] text-xs text-[var(--ui-text-muted)]">
                  <th scope="col" className="py-2 pr-3">Step</th>
                  <th scope="col" className="py-2 px-3">Range</th>
                  <th scope="col" className="py-2 pl-3">CSS clamp()</th>
                </tr>
              </thead>
              <tbody>
                {steps.map((step) => (
                  <tr key={step.name} className="border-b border-[var(--ui-border)] last:border-b-0">
                    <th scope="row" className="py-2 pr-3 font-mono font-semibold">
                      --text-{step.name}
                    </th>
                    <td className="py-2 px-3 font-mono tabular-nums text-xs text-[var(--ui-text-muted)]">
                      {step.minPx}px to {step.maxPx}px
                    </td>
                    <td className="py-2 pl-3 font-mono text-xs">{step.clampCss}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
