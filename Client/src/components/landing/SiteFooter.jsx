import { Link } from "react-router-dom";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container-wide footer-grid">
        <div className="footer-brand">
          <Link to="/" className="footer-wordmark">
            SkillBridge
          </Link>
          <p className="footer-desc">
            Skill-matched job discovery and transparent application tracking for
            students and recruiters.
          </p>
        </div>

        <div>
          <p className="footer-heading">Students</p>
          <ul className="footer-links">
            <li>
              <Link to="/jobs">Browse Jobs</Link>
            </li>
            <li>
              <Link to="/student/recommended">Recommended</Link>
            </li>
            <li>
              <Link to="/student/profile">Profile</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="footer-heading">Recruiters</p>
          <ul className="footer-links">
            <li>
              <Link to="/recruiter">Dashboard</Link>
            </li>
            <li>
              <Link to="/recruiter/jobs/new">Post a job</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="footer-heading">Account</p>
          <ul className="footer-links">
            <li>
              <Link to="/login">Log in</Link>
            </li>
            <li>
              <Link to="/signup">Sign up</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="container-wide footer-bottom">
        <p className="footer-copy">&copy; {year} SkillBridge</p>
      </div>
    </footer>
  );
}
