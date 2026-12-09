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
});
