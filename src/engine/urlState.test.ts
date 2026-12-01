import { describe, expect, it } from "vitest";
import {
  createDefaultWorkspaceState,
  decodeWorkspaceHash,
  encodeWorkspaceHash,
} from "./urlState";

describe("URL hash state encoding and validation", () => {
  it("round-trips a full WorkspaceState through base64url hash", () => {
    const initial = createDefaultWorkspaceState();
    initial.activeTheme = "dark";
    initial.targetLevel = "AAA";
    initial.cvdMode = "deuteranopia";
    initial.tokens.dark.primary = "#38BDF8";
    initial.typography.measureCh = 60;

    const hash = encodeWorkspaceHash(initial);
    expect(hash.startsWith("#s=")).toBe(true);

    const decoded = decodeWorkspaceHash(hash);
    expect(decoded.warning).toBeNull();
    expect(decoded.state).toEqual(initial);
  });

  it("returns default state with no warning when hash is empty", () => {
    const decoded = decodeWorkspaceHash("");
    expect(decoded.warning).toBeNull();
    expect(decoded.state).toEqual(createDefaultWorkspaceState());
  });

  it("falls back safely with warning on corrupted base64 or bad token hex", () => {
    const badBase64 = decodeWorkspaceHash("#s=not_valid_json!!!");
    expect(badBase64.warning).not.toBeNull();
    expect(badBase64.state).toEqual(createDefaultWorkspaceState());

    const invalidPayload = btoa(
      JSON.stringify({ v: 1, activeTheme: "light", tokens: { light: { primary: "bad" } } })
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const badHex = decodeWorkspaceHash(`#s=${invalidPayload}`);
    expect(badHex.warning).not.toBeNull();
    expect(badHex.state).toEqual(createDefaultWorkspaceState());
  });
});
