// Decorative illustration, not live data
export default function FloatingNotifications() {
  return (
    <div className="hero-floating-layer" aria-hidden="true">
      <div className="floating-pill floating-pill-left">
        <span className="floating-dot floating-dot-success" />
        <span>Interview booked &middot; just now</span>
      </div>

      <div className="floating-pill floating-pill-top-right">
        <span className="floating-monogram">NL</span>
        <span>Northwind Labs &middot; 38 applicants</span>
      </div>

      <div className="floating-pill floating-pill-bottom-right">
        <span className="floating-dot floating-dot-lime" />
        <span>+3 replies &middot; this morning</span>
      </div>
    </div>
  );
}
