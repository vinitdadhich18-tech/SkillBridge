import { Link } from "react-router-dom";
import { formatDate, isDeadlineExpired } from "../utils/format.js";
import Chip from "./ui/Chip.jsx";

const MAX_VISIBLE_SKILLS = 5;

export default function JobCard({ job }) {
  const expired = isDeadlineExpired(job.deadline);
  const skills = Array.isArray(job.skillsRequired) ? job.skillsRequired : [];
  const visibleSkills = skills.slice(0, MAX_VISIBLE_SKILLS);
  const overflowCount = skills.length - visibleSkills.length;

  return (
    <article className={`job-card-surface ${expired ? "job-card-expired" : ""}`}>
      <div className="job-card-main">
        <div>
          <h2 className="job-card-title">
            <Link to={`/jobs/${job._id}`}>{job.title}</Link>
          </h2>
          <p className="muted-text">
            {job.company} &bull; {job.location}
          </p>

          <div className="job-badges" style={{ marginTop: "var(--space-2)" }}>
            {typeof job.matchPercentage === "number" && (
              <Chip variant="lime">{job.matchPercentage}% match</Chip>
            )}
            <Chip variant="neutral">{job.jobType}</Chip>
            <Chip variant="neutral">{job.experienceLevel}</Chip>
            {expired && <Chip variant="danger">Expired</Chip>}
          </div>
        </div>

        <div className="job-card-aside">
          <Link to={`/jobs/${job._id}`} className="btn btn-secondary">
            View details
          </Link>
        </div>
      </div>

      <p className="job-salary">Salary: {job.salary}</p>

      {visibleSkills.length > 0 && (
        <ul className="tag-list" aria-label="Required skills">
          {visibleSkills.map((skill) => (
            <li key={skill} className="tag-chip">
              {skill}
            </li>
          ))}
          {overflowCount > 0 && (
            <li className="tag-chip">+{overflowCount} more</li>
          )}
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
