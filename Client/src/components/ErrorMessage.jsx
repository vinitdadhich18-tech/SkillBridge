import Button from "./Button.jsx";

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="alert-error" role="alert" aria-live="polite">
      <p className="error-text">{message}</p>
      {onRetry && (
        <Button type="button" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
