import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { applyForJob } from "../api/applications.js";
import { useAuth } from "../auth/useAuth.js";
import { COVER_LETTER_MAX } from "../utils/constants.js";
import { isHttpUrl } from "../utils/validators.js";
import Button from "./Button.jsx";
import FormField from "./FormField.jsx";

export default function ApplyForm({ jobId }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [coverLetter, setCoverLetter] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const hasResume = isHttpUrl(user?.resume?.url);

  if (!hasResume) {
    return (
      <section className="apply-box" id="apply" aria-label="Apply for job">
        <h2>Apply for this role</h2>
        <p className="muted-text">
          Please upload your PDF resume in your profile before applying.
        </p>
        <Link to="/student/profile" className="btn btn-primary">
          Upload resume in Profile
        </Link>
      </section>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFieldError("");
    setServerError("");

    const trimmed = coverLetter.trim();
    if (trimmed.length > COVER_LETTER_MAX) {
      setFieldError(`Cover letter cannot exceed ${COVER_LETTER_MAX} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await applyForJob(jobId, { coverLetter: trimmed });
      navigate("/student/applications", { replace: true });
    } catch (err) {
      setServerError(err?.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="apply-box" id="apply" aria-label="Apply for job">
      <h2>Apply for this role</h2>

      {serverError && (
        <div className="alert-error" role="alert" aria-live="polite">
          {serverError}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField
          id="apply-cover-letter"
          label="Cover letter (optional)"
          error={fieldError}
          hint={`${coverLetter.length} / ${COVER_LETTER_MAX} characters`}
        >
          <textarea
            id="apply-cover-letter"
            rows={4}
            className="form-input"
            value={coverLetter}
            onChange={(e) => {
              setCoverLetter(e.target.value);
              if (fieldError) setFieldError("");
            }}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={
              fieldError ? "apply-cover-letter-error" : "apply-cover-letter-hint"
            }
          />
        </FormField>

        <div>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit application"}
          </Button>
        </div>
      </form>
    </section>
  );
}
