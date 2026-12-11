import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { AuthProvider } from "../../auth/AuthContext.jsx";
import Hero from "./Hero.jsx";

function LocationEcho() {
  const loc = useLocation();
  return <div data-testid="location-echo">{`${loc.pathname}${loc.search}`}</div>;
}

describe("Phase 2: Landing Page, SiteHeader & MegaMenu", () => {
  const originalRAF = window.requestAnimationFrame;

  afterEach(() => {
    cleanup();
    window.requestAnimationFrame = originalRAF;
    window.scrollY = 0;
  });

  it("morphs SiteHeader from hero-top to floating pill on scroll and uses pill on internal pages", () => {
    window.requestAnimationFrame = (cb) => {
      cb();
      return 1;
    };
    Object.defineProperty(window, "scrollY", {
      writable: true,
      configurable: true,
      value: 0,
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    const headerBar = document.querySelector(".site-header-bar");
    expect(headerBar).toHaveClass("is-hero-top");

    act(() => {
      window.scrollY = 80;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(headerBar).toHaveClass("is-pill");

    cleanup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );
    expect(document.querySelector(".site-header-bar")).toHaveClass("is-pill");
  });

  it("opens MegaMenu disclosure, updates preview on focus, and returns focus on Escape", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    const trigger = screen.getByRole("button", { name: "Platform" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const megaMenu = document.getElementById("platform-mega-menu");
    expect(megaMenu).toHaveClass("is-open");

    const recLink = screen.getByRole("link", { name: /Recommended Jobs/i });
    fireEvent.focus(recLink);
    expect(screen.getByText("Skill-matched roles")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("wires Hero search pill and filter chips to /jobs URL params", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Hero />} />
            <Route path="/jobs" element={<LocationEcho />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("link", { name: "Internship" })
    ).toHaveAttribute("href", "/jobs?jobType=Internship");
    expect(screen.getByRole("link", { name: "Remote" })).toHaveAttribute(
      "href",
      "/jobs?location=Remote"
    );

    const searchInput = screen.getByRole("searchbox", { name: "Search jobs" });
    fireEvent.change(searchInput, { target: { value: "Node.js" } });
    fireEvent.submit(searchInput.closest("form"));

    expect(screen.getByTestId("location-echo")).toHaveTextContent(
      "/jobs?search=Node.js"
    );
  });

  it("navigates to /jobs unfiltered on empty Hero search submit", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Hero />} />
            <Route path="/jobs" element={<LocationEcho />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const searchInput = screen.getByRole("searchbox", { name: "Search jobs" });
    fireEvent.submit(searchInput.closest("form"));
    expect(screen.getByTestId("location-echo")).toHaveTextContent("/jobs");
  });

  it("renders decorative floating pills as aria-hidden, role CTAs, and accessible HowItWorks tabs", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    const floating = document.querySelector(".hero-floating-layer");
    expect(floating).toHaveAttribute("aria-hidden", "true");

    expect(
      screen.getByRole("link", { name: /Create student account/i })
    ).toHaveAttribute("href", "/signup?role=student");
    expect(
      screen.getByRole("link", { name: /Start hiring/i })
    ).toHaveAttribute("href", "/signup?role=recruiter");

    const studentTab = screen.getByRole("tab", { name: "For Students" });
    const recruiterTab = screen.getByRole("tab", { name: "For Recruiters" });
    expect(studentTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(studentTab, { key: "ArrowRight" });
    expect(recruiterTab).toHaveAttribute("aria-selected", "true");
    expect(recruiterTab).toHaveFocus();
  });
});
