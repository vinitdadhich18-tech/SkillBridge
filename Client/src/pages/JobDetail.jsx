import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJobById } from "../api/jobs.js";
import { useAuth } from "../auth/useAuth.js";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Spinner from "../components/Spinner.jsx";
import { formatDate, isDeadlineExpired } from "../utils/format.js";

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
      <main className="container">
        <Spinner label="Loading job details..." />
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="container">
        <section className="page-card">
          <ErrorMessage message={error || "Job not found"} />
          <p>
            <Link to="/jobs">Back to all jobs</Link>
          </p>
        </section>
      </main>
    );
  }

  const expired = isDeadlineExpired(job.deadline);

  return (
    <main className="container">
      <p>
        <Link to="/jobs">&larr; Back to all jobs</Link>
      </p>

      <article className="page-card">
        <div className="job-card-header">
          <div>
            <h1>{job.title}</h1>
            <p className="muted-text">
              {job.company} &bull; {job.location}
            </p>
          </div>
          <div className="job-badges">
            <span className="badge">{job.jobType}</span>
            <span className="badge">{job.experienceLevel}</span>
          </div>
        </div>

        <p className="job-salary">Salary: {job.salary}</p>
        <p className="muted-text">
          Application deadline: {formatDate(job.deadline)}{" "}
          {expired && <strong className="expired-label">(Expired)</strong>}
        </p>
        {job.createdBy?.name && (
          <p className="muted-text">Posted by {job.createdBy.name}</p>
        )}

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
              <Link to={`/jobs/${job._id}#apply`} className="btn btn-primary">
                Apply now
              </Link>
            )
          )}
        </div>
      </article>
    </main>
  );
}
