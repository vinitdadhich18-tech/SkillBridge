import { Link } from "react-router-dom";
import "./AuthPages.css";

const DEFAULT_BENEFITS = [
  "Skill-matched job discovery based on your real profile",
  "PDF resume snapshots attached at application time",
  "Transparent hiring stages from Applied to Accepted",
];

export default function AuthSplitLayout({
  headline = "Bridge your skills to the right opportunity.",
  benefits = DEFAULT_BENEFITS,
  children,
}) {
  return (
    <main className="auth-split-page">
      <aside className="auth-brand-panel" aria-label="SkillBridge overview">
        <div className="auth-brand-glow" aria-hidden="true" />
        <div className="auth-brand-inner">
          <Link to="/" className="auth-brand-logo">
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <rect width="32" height="32" rx="8" fill="#D2F801" />
              <path
                d="M11 20.5c0 1.4 1.6 2.5 5 2.5s5-1.1 5-2.7c0-1.7-1.4-2.3-4.6-2.9l-1-.2c-2.6-.5-4-1.3-4-3.1 0-1.9 1.9-3.1 4.8-3.1 2.7 0 4.5 1 4.6 2.7"
                stroke="#0B0D0E"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <span>SkillBridge</span>
          </Link>

          <div className="auth-brand-copy">
            <h2 className="auth-brand-headline">{headline}</h2>
            <ul className="auth-benefit-list">
              {benefits.map((item) => (
                <li key={item} className="auth-benefit-item">
                  <span className="auth-check-icon" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                    >
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-shell">
          <div className="auth-mobile-brand">
            <Link to="/" className="auth-mobile-wordmark">
              SkillBridge
            </Link>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
