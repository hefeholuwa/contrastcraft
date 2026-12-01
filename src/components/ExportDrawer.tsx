import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import type { SemanticTokens, ThemeMode } from "@/data/presets";
import {
  exportCssVariables,
  exportDesignTokensJson,
  exportTailwindV4Theme,
} from "@/engine/export";
import type { TypographyConfig } from "@/engine/typography";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ExportDrawer({
  open,
  onClose,
  tokens,
  typography,
}: {
  open: boolean;
  onClose: () => void;
  tokens: Record<ThemeMode, SemanticTokens>;
  typography: TypographyConfig;
}) {
  const [format, setFormat] = useState<"css" | "tailwind" | "json">("css");
  const [copied, setCopied] = useState(false);

  const cssText = exportCssVariables(tokens, typography);
  const tailwindText = exportTailwindV4Theme(tokens, typography);
  const jsonText = exportDesignTokensJson(tokens, typography);

  const activeText =
    format === "css" ? cssText : format === "tailwind" ? tailwindText : jsonText;
  const filename =
    format === "css"
      ? "contrastcraft-tokens.css"
      : format === "tailwind"
        ? "contrastcraft-theme.css"
        : "contrastcraft-tokens.json";

  const handleCopy = async () => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(activeText);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([activeText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Export design tokens"
      description="Copy or download production tokens for CSS variables, Tailwind v4, or JSON."
    >
      <Tabs value={format} onValueChange={(v) => setFormat(v as typeof format)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList aria-label="Export format">
            <TabsTrigger value="css">CSS variables</TabsTrigger>
            <TabsTrigger value="tailwind">Tailwind v4</TabsTrigger>
            <TabsTrigger value="json">JSON tokens</TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download {filename}
            </Button>
          </div>
        </div>

        {(["css", "tailwind", "json"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <pre className="max-h-96 overflow-auto rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-3 font-mono text-xs leading-relaxed">
              <code>{tab === "css" ? cssText : tab === "tailwind" ? tailwindText : jsonText}</code>
            </pre>
          </TabsContent>
        ))}
      </Tabs>
    </Dialog>
  );
}
