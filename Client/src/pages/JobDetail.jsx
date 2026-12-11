import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJobById } from "../api/jobs.js";
import { useAuth } from "../auth/useAuth.js";
import ApplyForm from "../components/ApplyForm.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Spinner from "../components/Spinner.jsx";
import Card from "../components/ui/Card.jsx";
import Chip from "../components/ui/Chip.jsx";
import { formatDate, isDeadlineExpired } from "../utils/format.js";
import "../styles/StudentPages.css";

export default function JobDetail() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();

  const [result, setResult] = useState({ id: null, job: null, error: "" });
  const loading = result.id !== id;
  const { job, error } = result;

  useEffect(() => {
    let active = true;

    getJobById(id)
      .then((data) => {
        if (!active) return;
        setResult({ id, job: data.job || null, error: "" });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          id,
          job: null,
          error: err?.message || "Failed to load job details.",
        });
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="app-shell-main">
        <Spinner label="Loading job details..." />
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="app-shell-main">
        <Card>
          <ErrorMessage message={error || "Job not found"} />
          <p>
            <Link to="/jobs">Back to all jobs</Link>
          </p>
        </Card>
      </main>
    );
  }

  const expired = isDeadlineExpired(job.deadline);

  return (
    <main className="app-shell-main">
      <p>
        <Link to="/jobs">&larr; Back to all jobs</Link>
      </p>

      <div className="job-detail-grid">
        <Card as="article" className="stack-md">
          <div>
            <h1>{job.title}</h1>
            <p className="muted-text">
              {job.company} &bull; {job.location}
            </p>
            <div className="job-badges" style={{ marginTop: "var(--space-2)" }}>
              <Chip variant="neutral">{job.jobType}</Chip>
              <Chip variant="neutral">{job.experienceLevel}</Chip>
              {expired && <Chip variant="danger">Expired</Chip>}
            </div>
          </div>

          <hr className="divider" />

          <section>
            <h2>Description</h2>
            <p className="job-description">{job.description}</p>
          </section>

          {Array.isArray(job.requirements) && job.requirements.length > 0 && (
            <section>
              <h2>Requirements</h2>
              <ul className="action-list">
                {job.requirements.map((req, index) => (
                  <li key={`${index}-${req}`}>{req}</li>
                ))}
              </ul>
            </section>
          )}

          {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
            <section>
              <h2>Required Skills</h2>
              <ul className="tag-list">
                {job.skillsRequired.map((skill) => (
                  <li key={skill} className="tag-chip">
                    {skill}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Card>

        <aside className="job-detail-sidebar stack-md">
          <div>
            <p className="job-salary">Salary: {job.salary}</p>
            <p className="muted-text">
              Application deadline: {formatDate(job.deadline)}{" "}
              {expired && <strong className="expired-label">(Expired)</strong>}
            </p>
            {job.createdBy?.name && (
              <p className="muted-text">Posted by {job.createdBy.name}</p>
            )}
          </div>

          <hr className="divider" />

          <div className="hero-actions">
            {!isAuthenticated && (
              <Link to="/login" className="btn btn-primary">
                Log in to apply
              </Link>
            )}

            {isAuthenticated && user?.role === "student" && (
              expired ? (
                <p className="muted-text" role="status">
                  Applications are closed because the deadline has passed.
                </p>
              ) : (
                <ApplyForm jobId={job._id} />
              )
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
