import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Reveal from "./Reveal.jsx";
import RevealGroup from "./RevealGroup.jsx";
import { useScrolled } from "../../hooks/useScrolled.js";

function ScrolledProbe({ threshold = 40 }) {
  const scrolled = useScrolled(threshold);
  return <div data-testid="scrolled">{scrolled ? "yes" : "no"}</div>;
}

describe("Phase 1 Motion & Hooks", () => {
  const originalIO = globalThis.IntersectionObserver;
  const originalMatchMedia = window.matchMedia;
  const originalRAF = window.requestAnimationFrame;

  afterEach(() => {
    cleanup();
    globalThis.IntersectionObserver = originalIO;
    window.matchMedia = originalMatchMedia;
    window.requestAnimationFrame = originalRAF;
    window.scrollY = 0;
  });

  it("reveals on intersection, unobserves when once=true, and does not re-hide", () => {
    let observerCallback = null;
    const observeMock = vi.fn();
    const unobserveMock = vi.fn();
    const disconnectMock = vi.fn();

    globalThis.IntersectionObserver = class {
      constructor(cb) {
        observerCallback = cb;
      }
      observe(el) {
        observeMock(el);
      }
      unobserve(el) {
        unobserveMock(el);
      }
      disconnect() {
        disconnectMock();
      }
    };

    render(
      <Reveal as="section" delay={120}>
        <p>Reveal content</p>
      </Reveal>
    );

    const section = screen.getByText("Reveal content").closest("section");
    expect(section).toHaveClass("reveal");
    expect(section).not.toHaveClass("is-visible");
    expect(section).toHaveStyle({ "--reveal-delay": "120ms" });
    expect(observeMock).toHaveBeenCalledWith(section);

    act(() => {
      observerCallback([{ target: section, isIntersecting: true }]);
    });

    expect(section).toHaveClass("is-visible");
    expect(unobserveMock).toHaveBeenCalledWith(section);

    // Subsequent non-intersecting callback should not hide when once=true
    act(() => {
      observerCallback([{ target: section, isIntersecting: false }]);
    });
    expect(section).toHaveClass("is-visible");
  });

  it("is immediately visible when IntersectionObserver is unavailable", () => {
    globalThis.IntersectionObserver = undefined;

    render(<Reveal>No IO fallback</Reveal>);
    expect(screen.getByText("No IO fallback")).toHaveClass("is-visible");
  });

  it("is immediately visible when prefers-reduced-motion: reduce is active", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    render(<Reveal>Reduced motion</Reveal>);
    expect(screen.getByText("Reduced motion")).toHaveClass("is-visible");
  });

  it("staggers RevealGroup children delays capped at maxDelay", () => {
    globalThis.IntersectionObserver = undefined;

    render(
      <RevealGroup baseDelay={50} step={100} maxDelay={200}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
      </RevealGroup>
    );

    expect(screen.getByText("One").parentElement).toHaveStyle({
      "--reveal-delay": "50ms",
    });
    expect(screen.getByText("Two").parentElement).toHaveStyle({
      "--reveal-delay": "150ms",
    });
    expect(screen.getByText("Three").parentElement).toHaveStyle({
      "--reveal-delay": "200ms",
    });
  });

  it("useScrolled updates state when window.scrollY crosses threshold", () => {
    window.requestAnimationFrame = (cb) => {
      cb();
      return 1;
    };

    Object.defineProperty(window, "scrollY", {
      writable: true,
      configurable: true,
      value: 0,
    });

    render(<ScrolledProbe threshold={40} />);
    expect(screen.getByTestId("scrolled")).toHaveTextContent("no");

    act(() => {
      window.scrollY = 60;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByTestId("scrolled")).toHaveTextContent("yes");

    act(() => {
      window.scrollY = 10;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByTestId("scrolled")).toHaveTextContent("no");
  });

  it("keeps below-the-fold elements hidden after 2000ms and reveals in-viewport fallback", () => {
    vi.useFakeTimers();
    const originalInnerHeight = window.innerHeight;
    const originalInnerWidth = window.innerWidth;

    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 1280,
    });

    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    try {
      render(
        <div>
          <Reveal>Below fold</Reveal>
          <Reveal>In viewport</Reveal>
        </div>
      );

      const belowFoldEl = screen.getByText("Below fold");
      const inViewportEl = screen.getByText("In viewport");

      belowFoldEl.getBoundingClientRect = () => ({
        top: 1500,
        bottom: 1600,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
      });
      inViewportEl.getBoundingClientRect = () => ({
        top: 100,
        bottom: 200,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
      });

      act(() => {
        vi.advanceTimersByTime(2500);
      });

      expect(belowFoldEl).not.toHaveClass("is-visible");
      expect(inViewportEl).toHaveClass("is-visible");
    } finally {
      Object.defineProperty(window, "innerHeight", {
        configurable: true,
        value: originalInnerHeight,
      });
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: originalInnerWidth,
      });
      vi.useRealTimers();
    }
  });
});
