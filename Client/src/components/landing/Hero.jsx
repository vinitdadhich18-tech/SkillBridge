import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import FloatingNotifications from "./FloatingNotifications.jsx";

const EXAMPLE_QUERIES = [
  "Node.js internship",
  "Remote React developer",
  "Full-Time backend engineer",
  "Python fresher roles",
];

const HERO_CHIPS = [
  { label: "Internship", to: "/jobs?jobType=Internship" },
  { label: "Full-Time", to: "/jobs?jobType=Full-Time" },
  { label: "Contract", to: "/jobs?jobType=Contract" },
  { label: "Remote", to: "/jobs?location=Remote" },
];

function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Hero() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const dashboardPath = user?.role === "recruiter" ? "/recruiter" : "/student";

  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [charCount, setCharCount] = useState(EXAMPLE_QUERIES[0].length);

  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || focused || query.trim().length > 0) {
      return undefined;
    }

    const currentText = EXAMPLE_QUERIES[placeholderIndex];
    const isComplete = charCount >= currentText.length;

    const timer = setTimeout(
      () => {
        if (!isComplete) {
          setCharCount((c) => c + 1);
        } else {
          setPlaceholderIndex((idx) => (idx + 1) % EXAMPLE_QUERIES.length);
          setCharCount(0);
        }
      },
      isComplete ? 1800 : 55
    );

    return () => clearTimeout(timer);
  }, [charCount, focused, placeholderIndex, query, reducedMotion]);

  const activePlaceholder = reducedMotion
    ? "Search roles by title, company, or skill"
    : EXAMPLE_QUERIES[placeholderIndex].slice(0, Math.max(charCount, 1));

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate("/jobs");
      return;
    }
    const params = new URLSearchParams({ search: trimmed });
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <section className="hero-section">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-container">
        <FloatingNotifications />

        <div className="hero-content">
          <h1 className="hero-title">
            Find the role that fits your skills
          </h1>
          <p className="hero-subtitle">
            SkillBridge connects students with skill-matched opportunities and
            gives recruiters a clear, resume-backed hiring workflow.
          </p>

          <form
            role="search"
            aria-label="Search jobs"
            className="hero-search-pill"
            onSubmit={handleSearchSubmit}
          >
            <label htmlFor="hero-search-input" className="sr-only">
              Search jobs
            </label>
            <span className="hero-search-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </span>
            <input
              id="hero-search-input"
              type="search"
              enterKeyHint="search"
              className="hero-search-input"
              placeholder={activePlaceholder}
              value={query}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="submit"
              className="hero-search-submit"
              aria-label="Search jobs"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>

          <div className="hero-chips" aria-label="Quick job filters">
            {HERO_CHIPS.map((chip) => (
              <Link key={chip.label} to={chip.to} className="hero-chip">
                {chip.label}
              </Link>
            ))}
          </div>

          <div className="hero-cta-row">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-hero-lime">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/signup" className="btn-hero-lime">
                  Create an account
                </Link>
                <Link to="/login" className="btn-hero-outline">
                  Sign in to your account
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
