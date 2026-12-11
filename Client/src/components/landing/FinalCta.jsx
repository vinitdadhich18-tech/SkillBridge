import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import Reveal from "../motion/Reveal.jsx";

export default function FinalCta() {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user?.role === "recruiter" ? "/recruiter" : "/student";

  return (
    <section className="final-cta-section">
      <div className="final-cta-glow" aria-hidden="true" />
      <div className="container-wide final-cta-inner">
        <Reveal as="div">
          <h2 className="final-cta-title">Ready to bridge the gap?</h2>
          <p className="final-cta-subtitle">
            Start browsing open opportunities or set up your SkillBridge
            account in minutes.
          </p>
          <div className="hero-cta-row">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-hero-lime">
                Open your dashboard
              </Link>
            ) : (
              <Link to="/signup" className="btn-hero-lime">
                Get started free
              </Link>
            )}
            <Link to="/jobs" className="btn-hero-outline">
              Browse jobs
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
