import { useState } from "react";
import { validateFile } from "../utils/validators.js";

export default function FileUpload({
  id,
  label,
  accept,
  hint,
  allowedTypes,
  maxBytes,
  typeError,
  sizeError,
  onUpload,
  disabled = false,
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    setError("");
    setSuccess("");

    if (!file) {
      return;
    }

    const validationError = validateFile(file, {
      allowedTypes,
      maxBytes,
      typeError,
      sizeError,
    });

    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const message = await onUpload(file);
      setSuccess(message || "File uploaded successfully.");
    } catch (err) {
      setError(err?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">
        {label}
      </label>

      <input
        id={id}
        type="file"
        accept={accept}
        className="form-input"
        disabled={uploading || disabled}
        onChange={handleFileChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />

      {hint && (
        <p id={`${id}-hint`} className="form-hint">
          {hint}
        </p>
      )}

      {uploading && (
        <p className="muted-text" role="status" aria-live="polite">
          Uploading...
        </p>
      )}

      {error && (
        <p id={`${id}-error`} className="form-error" role="alert" aria-live="polite">
          {error}
        </p>
      )}

      {success && (
        <p className="alert-success" role="status" aria-live="polite">
          {success}
        </p>
      )}
    </div>
  );
}
