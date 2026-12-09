import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecommendedJobs } from "../../api/jobs.js";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import JobCard from "../../components/JobCard.jsx";
import Spinner from "../../components/Spinner.jsx";

export default function Recommended() {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({
    key: null,
    jobs: [],
    userSkills: [],
    needsSkills: false,
    error: "",
  });

  const loading = result.key !== reloadKey;
  const { jobs, userSkills, needsSkills, error } = result;

  useEffect(() => {
    let active = true;

    getRecommendedJobs()
      .then((data) => {
        if (!active) return;
        setResult({
          key: reloadKey,
          jobs: data.jobs || [],
          userSkills: data.userSkills || [],
          needsSkills: false,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        const isMissingSkills =
          err?.status === 400 &&
          String(err?.message || "").toLowerCase().includes("skills");

        setResult({
          key: reloadKey,
          jobs: [],
          userSkills: [],
          needsSkills: isMissingSkills,
          error: isMissingSkills
            ? ""
            : err?.message || "Failed to load recommended jobs.",
        });
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <main className="container">
      <section className="page-card">
        <h1>Recommended Jobs</h1>
        <p className="muted-text">
          Jobs matched and ranked by the backend based on your profile skills.
        </p>

        {!loading && userSkills.length > 0 && (
          <div className="hero-actions">
            <span className="muted-text">Your skills:</span>
            <ul className="tag-list" aria-label="Your skills">
              {userSkills.map((skill) => (
                <li key={skill} className="tag-chip">
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="jobs-results">
        {loading && <Spinner label="Loading recommendations..." />}

        {!loading && needsSkills && (
          <EmptyState
            title="Add your skills to get recommendations"
            description="Your profile does not list any skills yet. Add skills to see how well you match open roles."
            action={
              <Link to="/student/profile" className="btn btn-primary">
                Add skills in Profile
              </Link>
            }
          />
        )}

        {!loading && !needsSkills && error && (
          <ErrorMessage
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!loading && !needsSkills && !error && jobs.length === 0 && (
          <EmptyState
            title="No matching jobs found"
            description="None of the current job postings match your listed skills yet."
            action={
              <Link to="/student/jobs" className="btn btn-secondary">
                Browse all jobs
              </Link>
            }
          />
        )}

        {!loading && !needsSkills && !error && jobs.length > 0 && (
          <div className="jobs-list">
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
