import { useEffect, useReducer, useState } from "react";
import { X } from "lucide-react";
import { encodeWorkspaceHash } from "@/engine/urlState";
import { createInitialStoreState, workspaceReducer } from "@/state/workspace";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HeaderBar } from "@/components/HeaderBar";
import { TokenEditor } from "@/components/TokenEditor";
import { ContrastMatrix } from "@/components/ContrastMatrix";
import { ComponentPreview } from "@/components/ComponentPreview";
import { TypographyBuilder } from "@/components/TypographyBuilder";
import { ExportDrawer } from "@/components/ExportDrawer";

export function App() {
  const [store, dispatch] = useReducer(
    workspaceReducer,
    typeof window !== "undefined" ? window.location.hash : "",
    createInitialStoreState
  );
  const [activeTab, setActiveTab] = useState<"matrix" | "preview" | "typography">("matrix");
  const [exportOpen, setExportOpen] = useState(false);

  const { workspace, undoStack, warning, statusNotice } = store;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextHash = encodeWorkspaceHash(workspace);
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  useEffect(() => {
    const onHashChange = () => {
      dispatch({ type: "RESET_FROM_HASH", hash: window.location.hash });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleCopyShareLink = async () => {
    const nextHash = encodeWorkspaceHash(workspace);
    window.history.replaceState(null, "", nextHash);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderBar
        activePresetId={workspace.activePresetId}
        activeTheme={workspace.activeTheme}
        canUndo={undoStack.length > 0}
        onSelectPreset={(presetId) => dispatch({ type: "SELECT_PRESET", presetId })}
        onSetTheme={(theme) => dispatch({ type: "SET_THEME", theme })}
        onUndo={() => dispatch({ type: "UNDO_FIX" })}
        onCopyShareLink={handleCopyShareLink}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {warning && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[#F59E0B] bg-[#FEF3C7] px-4 py-2.5 text-sm text-[#78350F]"
          >
            <span>{warning}</span>
            <button
              type="button"
              aria-label="Dismiss warning"
              onClick={() => dispatch({ type: "DISMISS_WARNING" })}
              className="rounded p-1 hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[340px_1fr] items-start">
          <aside aria-label="Semantic color tokens">
            <TokenEditor
              activeTheme={workspace.activeTheme}
              tokens={workspace.tokens[workspace.activeTheme]}
              onUpdateToken={(key, hex) => dispatch({ type: "UPDATE_TOKEN", key, hex })}
            />
          </aside>

          <section aria-label="Workbench analysis">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as typeof activeTab)}
            >
              <TabsList aria-label="Workbench views">
                <TabsTrigger value="matrix">Contrast Matrix</TabsTrigger>
                <TabsTrigger value="preview">Component Preview</TabsTrigger>
                <TabsTrigger value="typography">Fluid Type Scale</TabsTrigger>
              </TabsList>

              <TabsContent value="matrix">
                <ContrastMatrix
                  activeTheme={workspace.activeTheme}
                  targetLevel={workspace.targetLevel}
                  tokensByTheme={workspace.tokens}
                  statusNotice={statusNotice}
                  onSetTargetLevel={(level) => dispatch({ type: "SET_TARGET_LEVEL", level })}
                  onApplySmartFix={(key, hex, note) =>
                    dispatch({ type: "APPLY_SMART_FIX", key, hex, note })
                  }
                />
              </TabsContent>

              <TabsContent value="preview">
                <ComponentPreview
                  activeTheme={workspace.activeTheme}
                  tokens={workspace.tokens[workspace.activeTheme]}
                  cvdMode={workspace.cvdMode}
                  onSetCvdMode={(mode) => dispatch({ type: "SET_CVD_MODE", mode })}
                />
              </TabsContent>

              <TabsContent value="typography">
                <TypographyBuilder
                  typography={workspace.typography}
                  onUpdate={(patch) => dispatch({ type: "UPDATE_TYPOGRAPHY", patch })}
                />
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </main>

      <ExportDrawer
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        tokens={workspace.tokens}
        typography={workspace.typography}
      />
    </div>
  );
}
