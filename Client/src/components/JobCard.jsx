import { Link } from "react-router-dom";
import { formatDate, isDeadlineExpired } from "../utils/format.js";

export default function JobCard({ job }) {
  const expired = isDeadlineExpired(job.deadline);

  return (
    <article className="page-card job-card">
      <div className="job-card-header">
        <div>
          <h2 className="job-card-title">
            <Link to={`/jobs/${job._id}`}>{job.title}</Link>
          </h2>
          <p className="muted-text">
            {job.company} &bull; {job.location}
          </p>
        </div>

        <div className="job-badges">
          {typeof job.matchPercentage === "number" && (
            <span className="badge badge-match">{job.matchPercentage}% match</span>
          )}
          <span className="badge">{job.jobType}</span>
          <span className="badge">{job.experienceLevel}</span>
        </div>
      </div>

      <p className="job-salary">Salary: {job.salary}</p>

      {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
        <ul className="tag-list" aria-label="Required skills">
          {job.skillsRequired.map((skill) => (
            <li key={skill} className="tag-chip">
              {skill}
            </li>
          ))}
        </ul>
      )}

      <div className="job-card-footer">
        <span className="muted-text">
          Deadline: {formatDate(job.deadline)}{" "}
          {expired && <strong className="expired-label">(Expired)</strong>}
        </span>
        {job.createdBy?.name && (
          <span className="muted-text">Posted by {job.createdBy.name}</span>
        )}
      </div>
    </article>
  );
}
