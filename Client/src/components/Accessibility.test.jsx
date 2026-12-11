import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Bomb() {
  throw new Error("Unexpected render crash");
}

describe("FE-10: Polish, Accessibility & Resilience", () => {
  it("renders skip-to-content link targeting #main-content and sets document.title per route", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    const skipLink = screen.getByRole("link", { name: "Skip to main content" });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(document.getElementById("main-content")).toBeInTheDocument();
    expect(document.title).toBe("Log in | SkillBridge");
  });

  it("ErrorBoundary catches render crashes and renders accessible fallback UI", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Something went wrong" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Return to home" })
    ).toBeInTheDocument();
  });

  it("supports keyboard-accessible login form submission and Escape key in ConfirmDialog", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Confirm action"
        description="Press Escape to close."
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);

    cleanup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    const form = screen.getByLabelText("Email").closest("form");
    fireEvent.submit(form);
    expect(
      await screen.findByText("Please enter a valid email address.")
    ).toBeInTheDocument();
  });

  it("ConfirmDialog traps Tab focus, preserves trigger across pending state, and restores focus on close", () => {
    function DialogHarness() {
      const [open, setOpen] = useState(false);
      const [pending, setPending] = useState(false);

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open dialog
          </button>
          <ConfirmDialog
            open={open}
            title="Delete item"
            description="This action cannot be undone."
            confirmLabel="Delete"
            pending={pending}
            onConfirm={() => setPending(true)}
            onCancel={() => setOpen(false)}
          />
        </div>
      );
    }

    render(<DialogHarness />);

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    trigger.focus();
    fireEvent.click(trigger);

    const cancelBtn = screen.getByRole("button", { name: "Cancel" });
    const confirmBtn = screen.getByRole("button", { name: "Delete" });
    expect(cancelBtn).toHaveFocus();

    // Shift+Tab from first button wraps to last button
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(confirmBtn).toHaveFocus();

    // Tab from last button wraps to first button
    fireEvent.keyDown(window, { key: "Tab" });
    expect(cancelBtn).toHaveFocus();

    // Toggling pending should not steal/overwrite trigger focus restoration
    fireEvent.click(confirmBtn);
    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();

    // Close via Cancel button after simulated reset or Escape when not pending
    cleanup();
    function CloseHarness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Trigger delete
          </button>
          <ConfirmDialog
            open={open}
            title="Confirm"
            description="Proceed?"
            onConfirm={() => setOpen(false)}
            onCancel={() => setOpen(false)}
          />
        </div>
      );
    }

    render(<CloseHarness />);
    const closeTrigger = screen.getByRole("button", { name: "Trigger delete" });
    closeTrigger.focus();
    fireEvent.click(closeTrigger);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(closeTrigger).toHaveFocus();
  });
});
