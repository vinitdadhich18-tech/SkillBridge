import { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import AuthSplitLayout from "../components/ui/AuthSplitLayout.jsx";
import PasswordInput from "../components/ui/PasswordInput.jsx";
import { validateSignup } from "../utils/validators.js";

const SIGNUP_FIELD_IDS = {
  name: "signup-name",
  email: "signup-email",
  password: "signup-password",
  role: "signup-role",
  recruiterCode: "signup-recruiter-code",
};

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramRole = searchParams.get("role");
  const initialRole =
    paramRole === "recruiter" || paramRole === "student" ? paramRole : "student";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(initialRole);
  const [recruiterCode, setRecruiterCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const errorBannerRef = useRef(null);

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
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      document.getElementById(SIGNUP_FIELD_IDS[firstKey])?.focus();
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
      const msg = err?.message || "";
      if (msg === "Recruiter registration is not configured") {
        setServerError(
          "Recruiter registration is not configured by the administrator. Please contact the SkillBridge team to request recruiter access."
        );
      } else if (msg === "Invalid recruiter invitation code") {
        setServerError(
          "The recruiter invitation code is incorrect. Please check the code provided by the SkillBridge administrator and try again."
        );
      } else {
        setServerError(msg || "Unable to create account. Please try again.");
      }
      setTimeout(() => errorBannerRef.current?.focus(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout headline="Create your SkillBridge account.">
      <h1 className="auth-title">Sign up</h1>
      <p className="auth-subtitle">
        Create a SkillBridge student or recruiter account.
      </p>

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
        <FormField id="signup-name" label="Full name" error={fieldErrors.name}>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            className="form-input auth-input"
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
            className="form-input auth-input"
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
          <PasswordInput
            id="signup-password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hasError={Boolean(fieldErrors.password)}
            describedBy={
              fieldErrors.password
                ? "signup-password-error"
                : "signup-password-hint"
            }
            required
          />
        </FormField>

        <FormField id="signup-role" label="Account type" error={fieldErrors.role}>
          <select
            id="signup-role"
            name="role"
            className="form-input auth-input"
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
              className="form-input auth-input"
              value={recruiterCode}
              onChange={(e) => setRecruiterCode(e.target.value)}
              aria-invalid={Boolean(fieldErrors.recruiterCode)}
              aria-describedby={
                fieldErrors.recruiterCode
                  ? "signup-recruiter-code-error signup-recruiter-code-hint"
                  : "signup-recruiter-code-hint"
              }
              required
            />
            <p id="signup-recruiter-code-hint" className="form-hint">
              Enter the invitation code provided by the SkillBridge administrator. Don&apos;t have a code? Contact the SkillBridge team to request recruiter access.
            </p>
          </FormField>
        )}

        <Button
          type="submit"
          className="auth-submit-btn"
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting && (
            <span className="auth-inline-spinner" aria-hidden="true" />
          )}
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="auth-switch-copy">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthSplitLayout>
  );
}
