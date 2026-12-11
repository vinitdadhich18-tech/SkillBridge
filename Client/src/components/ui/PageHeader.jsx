export default function PageHeader({
  title,
  description,
  action = null,
  className = "",
}) {
  return (
    <header className={`ui-page-header ${className}`.trim()}>
      <div>
        <h1 className="ui-page-title">{title}</h1>
        {description && <p className="ui-page-description">{description}</p>}
      </div>
      {action && <div className="ui-page-action">{action}</div>}
    </header>
  );
}
