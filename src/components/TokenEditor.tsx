import { useEffect, useState } from "react";
import {
  TOKEN_METADATA,
  type SemanticTokens,
  type ThemeMode,
  type TokenGroup,
  type TokenKey,
} from "@/data/presets";
import { formatOklch, hexToRgb, parseColor, rgbToOklch } from "@/engine/color";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const GROUPS: ReadonlyArray<{ id: TokenGroup; label: string }> = [
  { id: "surfaces", label: "Surfaces" },
  { id: "text", label: "Text" },
  { id: "brand", label: "Brand" },
  { id: "chrome", label: "Chrome" },
  { id: "status", label: "Status" },
];

function TokenFieldRow({
  tokenKey,
  label,
  description,
  hex,
  onCommit,
}: {
  tokenKey: TokenKey;
  label: string;
  description: string;
  hex: string;
  onCommit: (key: TokenKey, hex: string) => void;
}) {
  const [draft, setDraft] = useState(hex);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(hex);
    setError(null);
  }, [hex]);

  const oklchText = formatOklch(rgbToOklch(hexToRgb(hex)));
  const inputId = `token-input-${tokenKey}`;
  const pickerId = `token-picker-${tokenKey}`;
  const errorId = `token-error-${tokenKey}`;

  const handleTextChange = (nextRaw: string) => {
    setDraft(nextRaw);
    const parsed = parseColor(nextRaw);
    if (parsed.ok) {
      setError(null);
      onCommit(tokenKey, parsed.value.hex);
    } else {
      setError(parsed.error);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 border-b border-[var(--ui-border)] pb-3 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--ui-text)]">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-[var(--ui-text-muted)]">
          {oklchText}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={pickerId} className="sr-only">
          {label} color picker
        </label>
        <input
          id={pickerId}
          type="color"
          value={hex}
          onChange={(e) => {
            const nextHex = e.target.value.toUpperCase();
            setDraft(nextHex);
            setError(null);
            onCommit(tokenKey, nextHex);
          }}
          className="h-9 w-10 shrink-0 cursor-pointer rounded border border-[var(--ui-border)] bg-transparent p-0.5"
        />
        <Input
          id={inputId}
          value={draft}
          onChange={(e) => handleTextChange(e.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          className="font-mono"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-[#B91C1C]">
          {error}
        </p>
      ) : (
        <p className="text-xs text-[var(--ui-text-muted)]">{description}</p>
      )}
    </div>
  );
}

export function TokenEditor({
  activeTheme,
  tokens,
  onUpdateToken,
}: {
  activeTheme: ThemeMode;
  tokens: SemanticTokens;
  onUpdateToken: (key: TokenKey, hex: string) => void;
}) {
  const [group, setGroup] = useState<TokenGroup>("surfaces");
  const visibleTokens = TOKEN_METADATA.filter((item) => item.group === group);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Semantic tokens ({activeTheme})</CardTitle>
        </div>
        <div role="radiogroup" aria-label="Token group" className="flex flex-wrap gap-1 pt-1">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={group === g.id}
              onClick={() => setGroup(g.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                group === g.id
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-text)]"
                  : "bg-[var(--ui-surface-subtle)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {visibleTokens.map((meta) => (
          <TokenFieldRow
            key={`${activeTheme}-${meta.key}`}
            tokenKey={meta.key}
            label={meta.label}
            description={meta.description}
            hex={tokens[meta.key]}
            onCommit={onUpdateToken}
          />
        ))}
      </CardContent>
    </Card>
  );
}
