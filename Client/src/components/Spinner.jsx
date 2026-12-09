export default function Spinner({ label = "Loading..." }) {
  return (
    <div className="spinner-box" role="status" aria-live="polite">
      <span>{label}</span>
    </div>
  );
}
