import { useState } from "react";
import { Check, Download, Link2, Moon, Sun, Undo2 } from "lucide-react";
import { PRESETS, type ThemeMode } from "@/data/presets";
import { Button } from "@/components/ui/button";

export interface HeaderBarProps {
  activePresetId: string;
  activeTheme: ThemeMode;
  canUndo: boolean;
  onSelectPreset: (presetId: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onUndo: () => void;
  onCopyShareLink: () => Promise<void> | void;
  onOpenExport: () => void;
}

export function HeaderBar({
  activePresetId,
  activeTheme,
  canUndo,
  onSelectPreset,
  onSetTheme,
  onUndo,
  onCopyShareLink,
  onOpenExport,
}: HeaderBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyShareLink();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-[var(--ui-text)]">
            ContrastCraft
          </h1>
          <label htmlFor="preset-select" className="sr-only">
            Color preset
          </label>
          <select
            id="preset-select"
            value={activePresetId === "custom" ? "" : activePresetId}
            onChange={(e) => {
              if (e.target.value) onSelectPreset(e.target.value);
            }}
            className="h-9 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-sm text-[var(--ui-text)]"
          >
            {activePresetId === "custom" && <option value="">Custom palette</option>}
            {PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Theme mode"
            className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={activeTheme === "light"}
              onClick={() => onSetTheme("light")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-sm font-medium cursor-pointer ${
                activeTheme === "light"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                  : "text-[var(--ui-text-muted)]"
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={activeTheme === "dark"}
              onClick={() => onSetTheme("dark")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-sm font-medium cursor-pointer ${
                activeTheme === "dark"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                  : "text-[var(--ui-text-muted)]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Dark
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={onUndo} disabled={!canUndo}>
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo fix
          </Button>

          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? "Copied link" : "Share link"}
          </Button>

          <Button size="sm" onClick={onOpenExport}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export tokens
          </Button>
        </div>
      </div>
    </header>
  );
}
