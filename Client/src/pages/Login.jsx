import { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import AuthSplitLayout from "../components/ui/AuthSplitLayout.jsx";
import PasswordInput from "../components/ui/PasswordInput.jsx";
import { validateLogin } from "../utils/validators.js";

const LOGIN_FIELD_IDS = {
  email: "login-email",
  password: "login-password",
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const errorBannerRef = useRef(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validateLogin({ email, password });
    setFieldErrors(errors);
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      document.getElementById(LOGIN_FIELD_IDS[firstKey])?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const destination = user?.role === "recruiter" ? "/recruiter" : "/student";
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err?.message || "Unable to sign in. Please try again.");
      setTimeout(() => errorBannerRef.current?.focus(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout headline="Welcome back to SkillBridge.">
      <h1 className="auth-title">Log in</h1>
      <p className="auth-subtitle">Sign in to your SkillBridge account.</p>

      {sessionExpired && !serverError && (
        <div className="alert-error" role="status" aria-live="polite">
          Your session has expired. Please log in again.
        </div>
      )}

      {serverError && (
        <div
          ref={errorBannerRef}
          tabIndex={-1}
          className="alert-error"
          role="alert"
          aria-live="polite"
        >
          {serverError}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField id="login-email" label="Email" error={fieldErrors.email}>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            className="form-input auth-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            required
          />
        </FormField>

        <FormField id="login-password" label="Password" error={fieldErrors.password}>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hasError={Boolean(fieldErrors.password)}
            describedBy={
              fieldErrors.password ? "login-password-error" : undefined
            }
            required
          />
        </FormField>

        <Button
          type="submit"
          className="auth-submit-btn"
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting && (
            <span className="auth-inline-spinner" aria-hidden="true" />
          )}
          {submitting ? "Signing in..." : "Log in"}
        </Button>
      </form>

      <p className="auth-switch-copy">
        Need an account? <Link to="/signup">Sign up</Link>
      </p>
    </AuthSplitLayout>
  );
}
