import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user?.role === "recruiter" ? "/recruiter" : "/student";

  return (
    <main className="container">
      <section className="page-card">
        <h1>SkillBridge</h1>
        <p className="muted-text">
          A focused hiring platform connecting students with verified skills to
          recruiter opportunities.
        </p>

        <div className="hero-actions">
          {isAuthenticated ? (
            <Link to={dashboardPath} className="btn btn-primary">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary">
                Create an account
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Sign in to your account
              </Link>
            </>
          )}
        </div>

        <div className="feature-grid">
          <article className="page-card">
            <h2>For Students</h2>
            <p className="muted-text">
              Build your profile, upload your resume, discover skill-matched roles,
              and track every application status.
            </p>
          </article>
          <article className="page-card">
            <h2>For Recruiters</h2>
            <p className="muted-text">
              Publish job openings, review qualified applicants with resume
              snapshots, and manage hiring stages.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
