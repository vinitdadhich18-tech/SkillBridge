import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import { validateSignup } from "../utils/validators.js";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [recruiterCode, setRecruiterCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    if (nextRole !== "recruiter") {
      setRecruiterCode("");
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.recruiterCode;
        return copy;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validateSignup({
      name,
      email,
      password,
      role,
      recruiterCode,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      };
      if (role === "recruiter") {
        payload.recruiterCode = recruiterCode.trim();
      }
      const user = await signup(payload);
      const destination = user?.role === "recruiter" ? "/recruiter" : "/student";
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err?.message || "Unable to create account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container">
      <section className="page-card auth-card">
        <h1>Sign up</h1>
        <p className="muted-text">Create a SkillBridge student or recruiter account.</p>

        {serverError && (
          <div className="alert-error" role="alert" aria-live="polite">
            {serverError}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField id="signup-name" label="Full name" error={fieldErrors.name}>
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "signup-name-error" : undefined}
              required
            />
          </FormField>

          <FormField id="signup-email" label="Email" error={fieldErrors.email}>
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
              required
            />
          </FormField>

          <FormField
            id="signup-password"
            label="Password"
            error={fieldErrors.password}
            hint="At least 8 characters"
          >
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "signup-password-error" : "signup-password-hint"
              }
              required
            />
          </FormField>

          <FormField id="signup-role" label="Account type" error={fieldErrors.role}>
            <select
              id="signup-role"
              name="role"
              className="form-input"
              value={role}
              onChange={(e) => handleRoleChange(e.target.value)}
              aria-invalid={Boolean(fieldErrors.role)}
            >
              <option value="student">Student</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </FormField>

          {role === "recruiter" && (
            <FormField
              id="signup-recruiter-code"
              label="Recruiter invitation code"
              error={fieldErrors.recruiterCode}
            >
              <input
                id="signup-recruiter-code"
                name="recruiterCode"
                type="text"
                autoComplete="off"
                className="form-input"
                value={recruiterCode}
                onChange={(e) => setRecruiterCode(e.target.value)}
                aria-invalid={Boolean(fieldErrors.recruiterCode)}
                aria-describedby={
                  fieldErrors.recruiterCode ? "signup-recruiter-code-error" : undefined
                }
                required
              />
            </FormField>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="muted-text">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
