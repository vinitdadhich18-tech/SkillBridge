import { createElement } from "react";

export default function Card({
  as = "div",
  variant = "default",
  className = "",
  children,
  ...props
}) {
  return createElement(
    as,
    {
      className: `ui-card ui-card-${variant} ${className}`.trim(),
      ...props,
    },
    children
  );
}
