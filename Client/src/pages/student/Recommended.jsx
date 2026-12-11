import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecommendedJobs } from "../../api/jobs.js";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import JobCard from "../../components/JobCard.jsx";
import Card from "../../components/ui/Card.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import "../../styles/StudentPages.css";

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
    <main className="app-shell-main">
      <PageHeader
        title="Recommended Jobs"
        description="Jobs matched and ranked by the backend based on your profile skills."
      />

      {!loading && userSkills.length > 0 && (
        <Card className="stack-sm" style={{ marginBottom: "var(--space-5)" }}>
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
        </Card>
      )}

      <div className="jobs-results">
        {loading && (
          <div role="status" aria-live="polite" className="jobs-list">
            <span className="sr-only">Loading recommendations...</span>
            {[0, 1, 2].map((idx) => (
              <Card key={idx} className="stack-sm">
                <Skeleton width="45%" height="1.5rem" />
                <Skeleton width="35%" height="1rem" />
              </Card>
            ))}
          </div>
        )}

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
