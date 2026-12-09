export default function EmptyState({ title, description, action }) {
  return (
    <section className="page-card empty-state" aria-live="polite">
      <h2>{title}</h2>
      {description && <p className="muted-text">{description}</p>}
      {action && <div className="hero-actions">{action}</div>}
    </section>
  );
}
