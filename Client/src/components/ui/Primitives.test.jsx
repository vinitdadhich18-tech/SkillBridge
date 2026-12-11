import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Card from "./Card.jsx";
import Chip from "./Chip.jsx";
import PageHeader from "./PageHeader.jsx";
import Skeleton from "./Skeleton.jsx";

describe("Phase 1 UI Primitives", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders Card, Chip, PageHeader, and Skeleton with expected classes and attributes", () => {
    render(
      <div>
        <PageHeader
          title="Test Header"
          description="Header summary"
          action={<button type="button">Action</button>}
        />
        <Card as="section" variant="muted">
          <Chip variant="lime">Featured</Chip>
          <Skeleton width="120px" height="20px" />
        </Card>
      </div>
    );

    expect(
      screen.getByRole("heading", { name: "Test Header" })
    ).toBeInTheDocument();
    expect(screen.getByText("Header summary")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Action" })).toBeInTheDocument();

    const chip = screen.getByText("Featured");
    expect(chip).toHaveClass("ui-chip", "ui-chip-lime");

    const section = chip.closest("section");
    expect(section).toHaveClass("ui-card", "ui-card-muted");
  });
});
