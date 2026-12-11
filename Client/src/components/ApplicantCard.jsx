import { useState } from "react";
import { formatDate } from "../utils/format.js";
import { isHttpUrl } from "../utils/validators.js";
import Button from "./Button.jsx";
import StatusBadge from "./StatusBadge.jsx";
import StatusSelect from "./StatusSelect.jsx";

const MAX_SKILLS_SHOWN = 3;

export default function ApplicantCard({
  application,
  onStatusChange,
  onInspect,
  asTableRow = false,
}) {
  const [updating, setUpdating] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [showCoverLetter, setShowCoverLetter] = useState(false);

  const applicant = application.applicant || {};
  const resumeHref = isHttpUrl(application.resumeUrl)
    ? application.resumeUrl
    : null;
  const avatarSrc = isHttpUrl(applicant.profilePicture?.url)
    ? applicant.profilePicture.url
    : null;
  const skills = Array.isArray(applicant.skills) ? applicant.skills : [];
  const visibleSkills = skills.slice(0, MAX_SKILLS_SHOWN);
  const extraSkills = skills.length - visibleSkills.length;

  const handleStatusSelect = async (nextStatus) => {
    if (nextStatus === application.status || updating) {
      return;
    }
    setStatusError("");
    setUpdating(true);
    try {
      await onStatusChange(application._id, nextStatus);
    } catch (err) {
      setStatusError(err?.message || "Failed to update status.");
    } finally {
      setUpdating(false);
    }
  };

  if (asTableRow) {
    return (
      <tr>
        <td data-label="Candidate">
          <div className="applicant-identity">
            {avatarSrc && (
              <img
                src={avatarSrc}
                alt={`${applicant.name || "Applicant"} profile`}
                className="avatar-img"
              />
            )}
            <div>
              <h2
                className="job-card-title"
                style={{ fontSize: "1rem", margin: 0 }}
              >
                {applicant.name || "Applicant"}
              </h2>
              {applicant.email && (
                <p className="muted-text" style={{ margin: "2px 0 0", fontSize: "0.875rem" }}>
                  {applicant.email}
                </p>
              )}
              {(applicant.college || applicant.branch || applicant.graduationYear) && (
                <p className="muted-text" style={{ margin: "2px 0 0", fontSize: "0.875rem" }}>
                  {[applicant.college, applicant.branch, applicant.graduationYear]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}
            </div>
          </div>

          {application.coverLetter && (
            <div className="cover-letter-section" style={{ marginTop: "var(--space-2)" }}>
              <Button
                type="button"
                variant="secondary"
                aria-expanded={showCoverLetter}
                onClick={() => setShowCoverLetter((prev) => !prev)}
              >
                {showCoverLetter ? "Hide cover letter" : "Show cover letter"}
              </Button>
              {showCoverLetter && (
                <p className="job-description cover-letter-body">
                  {application.coverLetter}
                </p>
              )}
            </div>
          )}
        </td>

        <td data-label="Skills">
          {visibleSkills.length > 0 ? (
            <ul className="tag-list" aria-label="Applicant skills">
              {visibleSkills.map((skill) => (
                <li key={skill} className="tag-chip">
                  {skill}
                </li>
              ))}
              {extraSkills > 0 && <li className="tag-chip">+{extraSkills}</li>}
            </ul>
          ) : (
            <span className="muted-text">&mdash;</span>
          )}
        </td>

        <td data-label="Applied">
          <span className="muted-text">
            Applied on {formatDate(application.createdAt)}
          </span>
        </td>

        <td data-label="Resume & Details">
          <div className="recruiter-row-actions">
            {resumeHref && (
              <a href={resumeHref} target="_blank" rel="noopener noreferrer">
                View resume (PDF)
              </a>
            )}
            {onInspect && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => onInspect(application)}
              >
                Details
              </Button>
            )}
          </div>
        </td>

        <td data-label="Status">
          <div className="applicant-status-controls">
            <StatusBadge status={application.status} />
            <StatusSelect
              id={`status-${application._id}`}
              value={application.status}
              applicantName={applicant.name || "applicant"}
              disabled={updating}
              onChange={handleStatusSelect}
            />
          </div>
          {statusError && (
            <div className="alert-error" role="alert" aria-live="polite" style={{ marginTop: "var(--space-2)" }}>
              {statusError}
            </div>
          )}
        </td>
      </tr>
    );
  }

  return (
    <article className="page-card">
      <div className="job-card-header">
        <div className="applicant-identity">
          {avatarSrc && (
            <img
              src={avatarSrc}
              alt={`${applicant.name || "Applicant"} profile`}
              className="avatar-img"
            />
          )}
          <div>
            <h2 className="job-card-title">{applicant.name || "Applicant"}</h2>
            {applicant.email && <p className="muted-text">{applicant.email}</p>}
            {(applicant.college || applicant.branch || applicant.graduationYear) && (
              <p className="muted-text">
                {[applicant.college, applicant.branch, applicant.graduationYear]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
          </div>
        </div>

        <div className="applicant-status-controls">
          <StatusBadge status={application.status} />
          <StatusSelect
            id={`status-${application._id}`}
            value={application.status}
            applicantName={applicant.name || "applicant"}
            disabled={updating}
            onChange={handleStatusSelect}
          />
        </div>
      </div>

      {statusError && (
        <div className="alert-error" role="alert" aria-live="polite">
          {statusError}
        </div>
      )}

      {skills.length > 0 && (
        <ul className="tag-list" aria-label="Applicant skills">
          {skills.map((skill) => (
            <li key={skill} className="tag-chip">
              {skill}
            </li>
          ))}
        </ul>
      )}

      {application.coverLetter && (
        <div className="cover-letter-section">
          <Button
            type="button"
            variant="secondary"
            aria-expanded={showCoverLetter}
            onClick={() => setShowCoverLetter((prev) => !prev)}
          >
            {showCoverLetter ? "Hide cover letter" : "Show cover letter"}
          </Button>
          {showCoverLetter && (
            <p className="job-description cover-letter-body">
              {application.coverLetter}
            </p>
          )}
        </div>
      )}

      <div className="job-card-footer">
        <span className="muted-text">
          Applied on {formatDate(application.createdAt)}
        </span>
        {resumeHref && (
          <a href={resumeHref} target="_blank" rel="noopener noreferrer">
            View resume (PDF)
          </a>
        )}
      </div>
    </article>
  );
}
