export default function Chip({
  variant = "neutral",
  className = "",
  children,
  ...props
}) {
  return (
    <span className={`ui-chip ui-chip-${variant} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}
