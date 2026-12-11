import { useEffect, useState } from "react";

/**
 * Returns true when window.scrollY exceeds the given threshold.
 * Uses a single passive scroll listener throttled with requestAnimationFrame.
 */
export function useScrolled(threshold = 40) {
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== "undefined" ? window.scrollY > threshold : false
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    let rafId = null;

    const update = () => {
      rafId = null;
      const next = window.scrollY > threshold;
      setScrolled((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (rafId === null) {
        let ranSync = false;
        const id = window.requestAnimationFrame(() => {
          ranSync = true;
          update();
        });
        if (!ranSync) {
          rafId = id;
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [threshold]);

  return scrolled;
}
