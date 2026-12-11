export default function Skeleton({
  width = "100%",
  height = "1rem",
  radius = "var(--radius-sm)",
  className = "",
}) {
  return (
    <span
      aria-hidden="true"
      className={`ui-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
    />
  );
}
