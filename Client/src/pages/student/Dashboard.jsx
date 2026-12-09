import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import { isHttpUrl } from "../../utils/validators.js";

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

  return (
    <main className="container">
      <section className="page-card">
        <h1>Student Dashboard</h1>
        <p className="muted-text">
          Welcome, {user?.name || "Student"}. Manage your profile and track your
          job applications.
        </p>

        <div className="dashboard-grid">
          <article className="page-card">
            <h2>Profile Completeness: {completenessPercent}%</h2>
            <p className="muted-text">
              {completedCount} of {checks.length} profile sections completed.
            </p>
            {missingItems.length > 0 ? (
              <p className="muted-text">
                Missing: {missingItems.map((item) => item.label).join(", ")}
              </p>
            ) : (
              <p className="alert-success">Your profile is complete.</p>
            )}
            <Link to="/student/profile" className="btn btn-primary">
              Edit profile
            </Link>
          </article>

          <article className="page-card">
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
          </article>
        </div>
      </section>
    </main>
  );
}
