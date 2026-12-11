import { useState } from "react";

export default function PasswordInput({
  id,
  name,
  autoComplete,
  value,
  onChange,
  hasError = false,
  describedBy,
  required = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-input-wrap">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        className="form-input auth-input password-field-input"
        value={value}
        onChange={onChange}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        required={required}
      />
      <button
        type="button"
        className="password-toggle-btn"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((prev) => !prev)}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
