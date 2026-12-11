import { createElement } from "react";
import { useReveal } from "../../hooks/useReveal.js";

/**
 * Progressive-enhancement scroll-reveal wrapper.
 * Preserves semantic element via `as` prop and never hides content from assistive tech.
 */
export default function Reveal({
  as = "div",
  delay = 0,
  once = true,
  threshold = 0.15,
  rootMargin = "0px 0px -8% 0px",
  className = "",
  style,
  children,
  ...props
}) {
  const [ref, isVisible] = useReveal({ once, threshold, rootMargin });

  return createElement(
    as,
    {
      ref,
      className: `reveal ${isVisible ? "is-visible" : ""} ${className}`.trim(),
      style: {
        ...style,
        "--reveal-delay": `${delay}ms`,
      },
      ...props,
    },
    children
  );
}
