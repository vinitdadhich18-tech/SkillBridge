import { useEffect, useState } from "react";
import { validateFile } from "../utils/validators.js";

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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
  showImagePreview = false,
}) {
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const processFile = async (file, resetInput) => {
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
      setSelectedInfo("");
      if (resetInput) resetInput();
      return;
    }

    setSelectedInfo(`${file.name} (${formatFileSize(file.size)})`);

    if (showImagePreview && typeof URL.createObjectURL === "function") {
      const nextPreview = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextPreview;
      });
    }

    setUploading(true);
    try {
      const message = await onUpload(file);
      setSuccess(message || "File uploaded successfully.");
    } catch (err) {
      setError(err?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (resetInput) resetInput();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    processFile(file, () => {
      event.target.value = "";
    });
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (uploading || disabled) return;
    const file = event.dataTransfer?.files?.[0];
    processFile(file);
  };

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">
        {label}
      </label>

      <label
        htmlFor={id}
        className={`dropzone-label ${dragging ? "is-dragging" : ""} ${
          uploading || disabled ? "is-disabled" : ""
        }`.trim()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading && !disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <span>
          {uploading ? "Uploading..." : "Drag & drop a file here, or click to browse"}
        </span>
        {selectedInfo && (
          <span className="muted-text" style={{ fontSize: "0.8125rem" }}>
            Selected: {selectedInfo}
          </span>
        )}
      </label>

      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={uploading || disabled}
        onChange={handleFileChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />

      {previewUrl && (
        <div className="avatar-preview">
          <img src={previewUrl} alt="Selected preview" className="avatar-img" />
        </div>
      )}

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
