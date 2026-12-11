import { Children, cloneElement, isValidElement } from "react";
import Reveal from "./Reveal.jsx";

/**
 * Staggers child Reveal animations using baseDelay + index * step (capped at maxDelay).
 */
export default function RevealGroup({
  baseDelay = 0,
  step = 80,
  maxDelay = 400,
  once = true,
  threshold = 0.15,
  rootMargin = "0px 0px -8% 0px",
  className = "",
  children,
}) {
  const items = Children.toArray(children).map((child, index) => {
    const delay = Math.min(baseDelay + index * step, maxDelay);

    if (isValidElement(child) && child.type === Reveal) {
      return cloneElement(child, {
        delay: child.props.delay ?? delay,
        once: child.props.once ?? once,
        threshold: child.props.threshold ?? threshold,
        rootMargin: child.props.rootMargin ?? rootMargin,
      });
    }

    return (
      <Reveal
        key={isValidElement(child) && child.key != null ? child.key : index}
        delay={delay}
        once={once}
        threshold={threshold}
        rootMargin={rootMargin}
      >
        {child}
      </Reveal>
    );
  });

  return <div className={className}>{items}</div>;
}
