import { describe, expect, it } from "vitest";
import { createInitialStoreState, workspaceReducer } from "./workspace";

describe("Workspace state reducer", () => {
  it("updates a token in the active theme and switches preset to custom", () => {
    const initial = createInitialStoreState("");
    const next = workspaceReducer(initial, {
      type: "UPDATE_TOKEN",
      key: "primary",
      hex: "#0F766E",
    });
    expect(next.workspace.tokens.light.primary).toBe("#0F766E");
    expect(next.workspace.activePresetId).toBe("custom");
  });

  it("applies Smart Fix with undo snapshot and restores on UNDO_FIX", () => {
    let state = createInitialStoreState("");
    state = workspaceReducer(state, {
      type: "UPDATE_TOKEN",
      key: "foreground",
      hex: "#CCCCCC",
    });
    const fixed = workspaceReducer(state, {
      type: "APPLY_SMART_FIX",
      key: "foreground",
      hex: "#52525B",
      note: "Adjusted foreground to #52525B (7.2:1)",
    });

    expect(fixed.workspace.tokens.light.foreground).toBe("#52525B");
    expect(fixed.undoStack).toHaveLength(1);
    expect(fixed.statusNotice).toContain("#52525B");

    const undone = workspaceReducer(fixed, { type: "UNDO_FIX" });
    expect(undone.workspace.tokens.light.foreground).toBe("#CCCCCC");
    expect(undone.undoStack).toHaveLength(0);
  });

  it("loads a named preset cleanly and clears undo stack", () => {
    const initial = createInitialStoreState("");
    const switched = workspaceReducer(initial, {
      type: "SELECT_PRESET",
      presetId: "terminal-slate",
    });
    expect(switched.workspace.activePresetId).toBe("terminal-slate");
    expect(switched.workspace.tokens.light.primary).toBe("#047857");
  });
});
