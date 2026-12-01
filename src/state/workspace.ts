import {
  PRESETS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
  type TokenKey,
} from "../data/presets";
import type { CvdMode } from "../engine/cvd";
import type { TypographyConfig } from "../engine/typography";
import { decodeWorkspaceHash, type WorkspaceState } from "../engine/urlState";

export interface WorkspaceStoreState {
  workspace: WorkspaceState;
  undoStack: Array<Record<ThemeMode, SemanticTokens>>;
  warning: string | null;
  statusNotice: string | null;
}

export type WorkspaceAction =
  | { type: "SET_THEME"; theme: ThemeMode }
  | { type: "SET_TARGET_LEVEL"; level: ContrastLevel }
  | { type: "SET_CVD_MODE"; mode: CvdMode }
  | { type: "SELECT_PRESET"; presetId: string }
  | { type: "UPDATE_TOKEN"; key: TokenKey; hex: string }
  | { type: "APPLY_SMART_FIX"; key: TokenKey; hex: string; note: string }
  | { type: "UNDO_FIX" }
  | { type: "UPDATE_TYPOGRAPHY"; patch: Partial<TypographyConfig> }
  | { type: "RESET_FROM_HASH"; hash: string }
  | { type: "DISMISS_WARNING" };

export function createInitialStoreState(hash: string): WorkspaceStoreState {
  const { state, warning } = decodeWorkspaceHash(hash);
  return {
    workspace: state,
    undoStack: [],
    warning,
    statusNotice: null,
  };
}

function cloneTokens(
  tokens: Record<ThemeMode, SemanticTokens>
): Record<ThemeMode, SemanticTokens> {
  return {
    light: { ...tokens.light },
    dark: { ...tokens.dark },
  };
}

export function workspaceReducer(
  state: WorkspaceStoreState,
  action: WorkspaceAction
): WorkspaceStoreState {
  switch (action.type) {
    case "SET_THEME":
      return {
        ...state,
        workspace: { ...state.workspace, activeTheme: action.theme },
      };

    case "SET_TARGET_LEVEL":
      return {
        ...state,
        workspace: { ...state.workspace, targetLevel: action.level },
      };

    case "SET_CVD_MODE":
      return {
        ...state,
        workspace: { ...state.workspace, cvdMode: action.mode },
      };

    case "SELECT_PRESET": {
      const preset = PRESETS.find((p) => p.id === action.presetId);
      if (!preset) return state;
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: preset.id,
          tokens: cloneTokens(preset.tokens),
        },
        undoStack: [],
        statusNotice: `Loaded preset ${preset.name}.`,
      };
    }

    case "UPDATE_TOKEN": {
      const theme = state.workspace.activeTheme;
      const nextHex = action.hex.toUpperCase();
      if (state.workspace.tokens[theme][action.key] === nextHex) {
        return state;
      }
      const nextTokens = cloneTokens(state.workspace.tokens);
      nextTokens[theme][action.key] = nextHex;
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: nextTokens,
        },
      };
    }

    case "APPLY_SMART_FIX": {
      const theme = state.workspace.activeTheme;
      const snapshot = cloneTokens(state.workspace.tokens);
      const nextTokens = cloneTokens(state.workspace.tokens);
      nextTokens[theme][action.key] = action.hex.toUpperCase();
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: nextTokens,
        },
        undoStack: [...state.undoStack.slice(-19), snapshot],
        statusNotice: action.note,
      };
    }

    case "UNDO_FIX": {
      if (state.undoStack.length === 0) return state;
      const previous = state.undoStack[state.undoStack.length - 1];
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: previous,
        },
        undoStack: state.undoStack.slice(0, -1),
        statusNotice: "Reverted last Smart Fix change.",
      };
    }

    case "UPDATE_TYPOGRAPHY": {
      const nextTypo = { ...state.workspace.typography, ...action.patch };
      if (nextTypo.maxViewportPx <= nextTypo.minViewportPx) {
        nextTypo.maxViewportPx = Math.max(1024, nextTypo.minViewportPx + 100);
      }
      if (nextTypo.maxBasePx < nextTypo.minBasePx) {
        nextTypo.maxBasePx = nextTypo.minBasePx;
      }
      return {
        ...state,
        workspace: {
          ...state.workspace,
          typography: nextTypo,
        },
      };
    }

    case "RESET_FROM_HASH": {
      const { state: decoded, warning } = decodeWorkspaceHash(action.hash);
      return {
        workspace: decoded,
        undoStack: [],
        warning,
        statusNotice: null,
      };
    }

    case "DISMISS_WARNING":
      return { ...state, warning: null };
  }
}
