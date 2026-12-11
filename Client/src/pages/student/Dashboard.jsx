import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyApplications } from "../../api/applications.js";
import { getRecommendedJobs } from "../../api/jobs.js";
import { useAuth } from "../../auth/useAuth.js";
import Reveal from "../../components/motion/Reveal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Card from "../../components/ui/Card.jsx";
import Chip from "../../components/ui/Chip.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { isHttpUrl } from "../../utils/validators.js";
import "../../styles/StudentPages.css";

export default function StudentDashboard() {
  const { user } = useAuth();

  const checks = [
    { label: "Bio", complete: Boolean(user?.bio?.trim()) },
    { label: "College", complete: Boolean(user?.college?.trim()) },
    { label: "Branch", complete: Boolean(user?.branch?.trim()) },
    { label: "Graduation year", complete: Boolean(user?.graduationYear) },
    {
      label: "Skills",
      complete: Array.isArray(user?.skills) && user.skills.length > 0,
    },
    { label: "Resume (PDF)", complete: isHttpUrl(user?.resume?.url) },
    {
      label: "Profile picture",
      complete: isHttpUrl(user?.profilePicture?.url),
    },
  ];

  const completedCount = checks.filter((item) => item.complete).length;
  const completenessPercent = Math.round((completedCount / checks.length) * 100);
  const missingItems = checks.filter((item) => !item.complete);

  const [recsState, setRecsState] = useState({
    loading: true,
    jobs: [],
    needsSkills: false,
    error: "",
  });

  const [appsState, setAppsState] = useState({
    loading: true,
    applications: [],
    error: "",
  });

  useEffect(() => {
    let active = true;

    getRecommendedJobs()
      .then((data) => {
        if (!active) return;
        setRecsState({
          loading: false,
          jobs: (data.jobs || []).slice(0, 3),
          needsSkills: false,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        const needsSkills =
          err?.status === 400 &&
          String(err?.message || "").toLowerCase().includes("skills");
        setRecsState({
          loading: false,
          jobs: [],
          needsSkills,
          error: needsSkills ? "" : err?.message || "Could not load recommendations.",
        });
      });

    getMyApplications({ page: 1, limit: 3 })
      .then((data) => {
        if (!active) return;
        setAppsState({
          loading: false,
          applications: data.applications || [],
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setAppsState({
          loading: false,
          applications: [],
          error: err?.message || "Could not load recent applications.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="app-shell-main">
      <PageHeader
        title="Student Dashboard"
        description={`Welcome, ${user?.name || "Student"}. Manage your profile and track your job applications.`}
        action={
          <Link to="/student/jobs" className="btn btn-primary">
            Browse jobs
          </Link>
        }
      />

      <div className="student-dash-grid">
        <Reveal as="div" className="dash-span-12">
          <Card>
            <div className="dash-widget-header">
              <h2>Profile Completeness: {completenessPercent}%</h2>
              <Link to="/student/profile" className="btn btn-primary">
                Edit profile
              </Link>
            </div>
            <p className="muted-text">
              {completedCount} of {checks.length} profile sections completed.
            </p>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Profile completeness"
              aria-valuenow={completenessPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-fill"
                style={{ width: `${completenessPercent}%` }}
              />
            </div>

            <ul className="completeness-list">
              {checks.map((item) => (
                <li key={item.label} className="completeness-item">
                  <span
                    className={`completeness-dot ${item.complete ? "is-done" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>

            {missingItems.length > 0 ? (
              <p className="muted-text">
                Missing: {missingItems.map((item) => item.label).join(", ")}
              </p>
            ) : (
              <p className="alert-success">Your profile is complete.</p>
            )}
          </Card>
        </Reveal>

        <Reveal as="div" className="dash-span-6" delay={60}>
          <Card>
            <div className="dash-widget-header">
              <h2>Recommended Jobs</h2>
              <Link to="/student/recommended">View all</Link>
            </div>

            {recsState.loading && (
              <p className="muted-text">Loading recommendations...</p>
            )}
            {!recsState.loading && recsState.needsSkills && (
              <p className="muted-text">
                Add skills in your <Link to="/student/profile">profile</Link> to
                unlock skill-matched roles.
              </p>
            )}
            {!recsState.loading && recsState.error && (
              <p className="muted-text">{recsState.error}</p>
            )}
            {!recsState.loading &&
              !recsState.needsSkills &&
              !recsState.error &&
              recsState.jobs.length === 0 && (
                <p className="muted-text">No matching jobs found yet.</p>
              )}
            {!recsState.loading && recsState.jobs.length > 0 && (
              <ul className="dash-mini-list">
                {recsState.jobs.map((job) => (
                  <li key={job._id} className="dash-mini-row">
                    <div>
                      <Link to={`/jobs/${job._id}`}>{job.title}</Link>
                      <p className="muted-text" style={{ margin: 0, fontSize: "0.875rem" }}>
                        {job.company} &bull; {job.location}
                      </p>
                    </div>
                    {typeof job.matchPercentage === "number" && (
                      <Chip variant="lime">{job.matchPercentage}% match</Chip>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Reveal>

        <Reveal as="div" className="dash-span-6" delay={120}>
          <Card>
            <div className="dash-widget-header">
              <h2>Recent Applications</h2>
              <Link to="/student/applications">Track all</Link>
            </div>

            {appsState.loading && (
              <p className="muted-text">Loading applications...</p>
            )}
            {!appsState.loading && appsState.error && (
              <p className="muted-text">{appsState.error}</p>
            )}
            {!appsState.loading &&
              !appsState.error &&
              appsState.applications.length === 0 && (
                <p className="muted-text">
                  No applications submitted yet.{" "}
                  <Link to="/student/jobs">Browse openings</Link>
                </p>
              )}
            {!appsState.loading && appsState.applications.length > 0 && (
              <ul className="dash-mini-list">
                {appsState.applications.map((appItem) => (
                  <li key={appItem._id} className="dash-mini-row">
                    <div>
                      {appItem.job ? (
                        <Link to={`/jobs/${appItem.job._id}`}>
                          {appItem.job.title}
                        </Link>
                      ) : (
                        <span>Job no longer available</span>
                      )}
                      {appItem.job?.company && (
                        <p className="muted-text" style={{ margin: 0, fontSize: "0.875rem" }}>
                          {appItem.job.company}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={appItem.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Reveal>

        <Reveal as="div" className="dash-span-12" delay={160}>
          <Card variant="muted">
            <h2>Quick Actions</h2>
            <ul className="action-list">
              <li>
                <Link to="/student/jobs">Browse all jobs</Link>
              </li>
              <li>
                <Link to="/student/recommended">View recommended jobs</Link>
              </li>
              <li>
                <Link to="/student/applications">Track my applications</Link>
              </li>
            </ul>
          </Card>
        </Reveal>
      </div>
    </main>
  );
}
