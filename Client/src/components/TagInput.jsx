import { useState } from "react";
import { PROFILE_LIMITS } from "../utils/constants.js";
import Button from "./Button.jsx";

export default function TagInput({
  id,
  label,
  tags = [],
  onChange,
  maxTags = PROFILE_LIMITS.maxSkills,
  maxLength = PROFILE_LIMITS.skillMax,
  placeholder = "Add a skill and press Enter",
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (!trimmed) {
      return;
    }
    if (trimmed.length > maxLength) {
      setError(`Skill cannot exceed ${maxLength} characters.`);
      return;
    }
    if (tags.length >= maxTags) {
      setError(`Cannot add more than ${maxTags} skills.`);
      return;
    }
    const exists = tags.some(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setError("Skill already added.");
      return;
    }

    setError("");
    onChange([...tags, trimmed]);
    setInput("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTag();
    }
  };

  const removeTag = (tagToRemove) => {
    setError("");
    onChange(tags.filter((tag) => tag !== tagToRemove));
  };

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">
        {label}
      </label>

      <div className="tag-input-row">
        <input
          id={id}
          type="text"
          className="form-input"
          value={input}
          placeholder={placeholder}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={handleKeyDown}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="button" variant="secondary" onClick={addTag}>
          Add
        </Button>
      </div>

      {error && (
        <p id={`${id}-error`} className="form-error" role="alert">
          {error}
        </p>
      )}

      {tags.length > 0 && (
        <ul className="tag-list" aria-label={`${label} list`}>
          {tags.map((tag) => (
            <li key={tag} className="tag-chip">
              <span>{tag}</span>
              <button
                type="button"
                className="tag-remove"
                aria-label={`Remove ${tag}`}
                onClick={() => removeTag(tag)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
