import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";

describe("ContrastCraft workbench integration", () => {
  beforeEach(() => {
    window.location.hash = "";
  });

  it("renders directly into the live workbench with passing preset summary", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "ContrastCraft" })).toBeInTheDocument();
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
    expect(screen.getByText(/Dark theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });

  it("shows inline validation error on bad hex input and preserves valid contrast", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Text" }));
    const fgInput = screen.getByLabelText("Foreground");
    fireEvent.change(fgInput, { target: { value: "#ZZZZ" } });

    expect(fgInput).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(/invalid color format/i);
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });

  it("filters failing pairs, runs Smart Fix, and supports Undo", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Text" }));
    const fgInput = screen.getByLabelText("Foreground");
    fireEvent.change(fgInput, { target: { value: "#D4D4D8" } });

    fireEvent.click(screen.getByRole("radio", { name: "Failing only" }));
    const table = screen.getByRole("table");
    expect(within(table).getByText("Body text on background")).toBeInTheDocument();

    const fixButtons = within(table).getAllByRole("button", { name: /Fix FG/i });
    fireEvent.click(fixButtons[0]);

    expect(screen.getByRole("status")).toHaveTextContent(/Adjusted foreground/i);
    fireEvent.click(screen.getByRole("button", { name: /Undo fix/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/Reverted last Smart Fix/i);
  });

  it("switches to Component Preview, Typography Builder, and opens Export dialog", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Component Preview" }));
    expect(screen.getByLabelText("Vision filter")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Fluid Type Scale" }));
    expect(screen.getByLabelText("Prose measure")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Export tokens/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/--cc-background/i)).toBeInTheDocument();
  });

  it("recovers safely with warning when initialized with a malformed URL hash", () => {
    window.location.hash = "#s=corrupted_hash_data";
    render(<App />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Could not decode share link/i);
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });
});
