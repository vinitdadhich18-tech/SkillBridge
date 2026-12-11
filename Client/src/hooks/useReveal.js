import { useEffect, useRef, useState } from "react";

const observerCache = new Map();

function getSharedObserver(threshold, rootMargin) {
  const key = `${threshold}|${rootMargin}`;
  if (observerCache.has(key)) {
    return observerCache.get(key);
  }

  const callbacks = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const handler = callbacks.get(entry.target);
        if (handler) {
          handler(entry);
        }
      }
    },
    { threshold, rootMargin }
  );

  const record = { observer, callbacks, key };
  observerCache.set(key, record);
  return record;
}

function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isInViewport(element) {
  if (!element || typeof element.getBoundingClientRect !== "function") {
    return false;
  }
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return false;
  }
  const viewportHeight =
    window.innerHeight || document.documentElement.clientHeight || 0;
  const viewportWidth =
    window.innerWidth || document.documentElement.clientWidth || 0;

  return (
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < viewportHeight &&
    rect.left < viewportWidth
  );
}

/**
 * Observes an element's intersection and returns [ref, isVisible].
 * Falls back to visible when IntersectionObserver is unavailable,
 * prefers-reduced-motion is enabled, or after a 2s safety timeout.
 */
export function useReveal({
  once = true,
  threshold = 0.15,
  rootMargin = "0px 0px -8% 0px",
} = {}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(
    () =>
      typeof IntersectionObserver === "undefined" || prefersReducedMotion()
  );

  useEffect(() => {
    if (isVisible && once) {
      return undefined;
    }

    const element = ref.current;
    if (!element) {
      return undefined;
    }

    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
      return undefined;
    }

    const record = getSharedObserver(threshold, rootMargin);
    let safetyTimer = null;

    const handleIntersect = (entry) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        if (once) {
          record.observer.unobserve(element);
          record.callbacks.delete(element);
          if (safetyTimer) {
            clearTimeout(safetyTimer);
            safetyTimer = null;
          }
        }
      } else if (!once) {
        setIsVisible(false);
      }
    };

    record.callbacks.set(element, handleIntersect);
    record.observer.observe(element);

    safetyTimer = setTimeout(() => {
      if (isInViewport(element)) {
        setIsVisible(true);
        if (once) {
          record.observer.unobserve(element);
          record.callbacks.delete(element);
        }
      }
    }, 2000);

    return () => {
      if (safetyTimer) {
        clearTimeout(safetyTimer);
      }
      record.observer.unobserve(element);
      record.callbacks.delete(element);
      if (record.callbacks.size === 0) {
        record.observer.disconnect();
        observerCache.delete(record.key);
      }
    };
  }, [isVisible, once, threshold, rootMargin]);

  return [ref, isVisible];
}
