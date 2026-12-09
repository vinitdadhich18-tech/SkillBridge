import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import { validateLogin } from "../utils/validators.js";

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validateLogin({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const destination = user?.role === "recruiter" ? "/recruiter" : "/student";
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err?.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container">
      <section className="page-card auth-card">
        <h1>Log in</h1>
        <p className="muted-text">Sign in to your SkillBridge account.</p>

        {sessionExpired && !serverError && (
          <div className="alert-error" role="status" aria-live="polite">
            Your session has expired. Please log in again.
          </div>
        )}

        {serverError && (
          <div className="alert-error" role="alert" aria-live="polite">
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
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              required
            />
          </FormField>

          <FormField id="login-password" label="Password" error={fieldErrors.password}>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              required
            />
          </FormField>

          <Button type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Log in"}
          </Button>
        </form>

        <p className="muted-text">
          Need an account? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </main>
  );
}
