import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import { useScrolled } from "../../hooks/useScrolled.js";
import Button from "../Button.jsx";
import MegaMenu from "./MegaMenu.jsx";
import { RECRUITER_ITEMS, STUDENT_ITEMS } from "./navigationData.js";
import "./SiteHeader.css";

export default function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === "/";
  const scrolled = useScrolled(40);
  const isPill = !isLanding || scrolled;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);

  const headerRef = useRef(null);
  const megaTriggerRef = useRef(null);
  const mobileToggleRef = useRef(null);
  const hoverTimerRef = useRef(null);

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    if (mobileOpen) setMobileOpen(false);
    if (megaOpen) setMegaOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (megaOpen) {
          setMegaOpen(false);
          megaTriggerRef.current?.focus();
        }
        if (mobileOpen) {
          setMobileOpen(false);
          mobileToggleRef.current?.focus();
        }
      }
    };

    const onMouseDown = (e) => {
      if (megaOpen && headerRef.current && !headerRef.current.contains(e.target)) {
        setMegaOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [megaOpen, mobileOpen]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const openMegaWithIntent = () => {
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(() => setMegaOpen(true), 120);
  };

  const closeMegaWithDelay = () => {
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(() => setMegaOpen(false), 120);
  };

  const handleLogout = () => {
    setMobileOpen(false);
    setMegaOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const closeAll = () => {
    setMobileOpen(false);
    setMegaOpen(false);
  };

  const renderDesktopAuthLinks = () => {
    if (!isAuthenticated) {
      return (
        <>
          <NavLink to="/login" className="header-btn header-btn-outline" onClick={closeAll}>
            Log in
          </NavLink>
          <NavLink to="/signup" className="header-btn header-btn-accent" onClick={closeAll}>
            Sign up
          </NavLink>
        </>
      );
    }

    return (
      <Button
        type="button"
        variant="secondary"
        className="header-logout-btn"
        onClick={handleLogout}
      >
        Logout
      </Button>
    );
  };

  const renderRoleNavItems = (onItemClick) => {
    if (!isAuthenticated) {
      return (
        <>
          <NavLink to="/jobs" className="nav-item" onClick={onItemClick}>
            Jobs
          </NavLink>
          <a href="/#for-students" className="nav-item" onClick={onItemClick}>
            For Students
          </a>
          <a href="/#for-recruiters" className="nav-item" onClick={onItemClick}>
            For Recruiters
          </a>
        </>
      );
    }

    if (user?.role === "recruiter") {
      return (
        <>
          <NavLink to="/recruiter" end className="nav-item" onClick={onItemClick}>
            Dashboard
          </NavLink>
          <NavLink to="/recruiter/jobs/new" className="nav-item" onClick={onItemClick}>
            Post job
          </NavLink>
        </>
      );
    }

    return (
      <>
        <NavLink to="/student" end className="nav-item" onClick={onItemClick}>
          Dashboard
        </NavLink>
        <NavLink to="/student/jobs" className="nav-item" onClick={onItemClick}>
          Jobs
        </NavLink>
        <NavLink to="/student/recommended" className="nav-item" onClick={onItemClick}>
          Recommended
        </NavLink>
        <NavLink to="/student/applications" className="nav-item" onClick={onItemClick}>
          Applications
        </NavLink>
        <NavLink to="/student/profile" className="nav-item" onClick={onItemClick}>
          Profile
        </NavLink>
      </>
    );
  };

  return (
    <header
      ref={headerRef}
      className={`site-header-shell ${isLanding ? "is-landing" : "is-internal"}`}
    >
      <div className={`site-header-bar ${isPill ? "is-pill" : "is-hero-top"}`}>
        <Link
          to="/"
          className="brand-mark-link"
          aria-label="SkillBridge — home"
          onClick={closeAll}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="brand-monogram"
          >
            <rect width="32" height="32" rx="8" fill="#D2F801" />
            <path
              d="M11 20.5c0 1.4 1.6 2.5 5 2.5s5-1.1 5-2.7c0-1.7-1.4-2.3-4.6-2.9l-1-.2c-2.6-.5-4-1.3-4-3.1 0-1.9 1.9-3.1 4.8-3.1 2.7 0 4.5 1 4.6 2.7"
              stroke="#0B0D0E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          <span className={`brand-wordmark ${isPill ? "is-collapsed" : ""}`}>
            SkillBridge
          </span>
        </Link>

        <nav aria-label="Primary" className="desktop-nav">
          {!isAuthenticated && (
            <div
              className="mega-trigger-wrap"
              onMouseEnter={openMegaWithIntent}
              onMouseLeave={closeMegaWithDelay}
            >
              <button
                ref={megaTriggerRef}
                type="button"
                className={`nav-item nav-trigger ${megaOpen ? "is-active" : ""}`}
                aria-expanded={megaOpen}
                aria-controls="platform-mega-menu"
                onClick={() => setMegaOpen((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setMegaOpen(true);
                  }
                }}
              >
                Platform
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  className={`chevron-icon ${megaOpen ? "is-rotated" : ""}`}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            </div>
          )}

          {renderRoleNavItems(closeAll)}
        </nav>

        <div className="header-actions">{renderDesktopAuthLinks()}</div>

        <button
          ref={mobileToggleRef}
          type="button"
          className="mobile-menu-btn"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-sheet"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? "Close" : "Menu"}
        </button>

        {!isAuthenticated && (
          <MegaMenu
            id="platform-mega-menu"
            open={megaOpen}
            onClose={() => setMegaOpen(false)}
            onMouseEnter={clearHoverTimer}
            onMouseLeave={closeMegaWithDelay}
          />
        )}
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-sheet"
          className="mobile-nav-sheet"
          role="dialog"
          aria-label="Mobile navigation"
        >
          <nav aria-label="Mobile primary" className="mobile-nav-links">
            {renderRoleNavItems(closeAll)}

            {!isAuthenticated && (
              <details className="mobile-accordion">
                <summary className="mobile-accordion-summary">Platform</summary>
                <div className="mobile-accordion-body">
                  <p className="mega-heading">For students</p>
                  {STUDENT_ITEMS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="mobile-sublink"
                      onClick={closeAll}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <p className="mega-heading">For recruiters</p>
                  {RECRUITER_ITEMS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="mobile-sublink"
                      onClick={closeAll}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </details>
            )}

            <div className="mobile-auth-actions">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/login"
                    className="btn btn-secondary mobile-action-btn"
                    onClick={closeAll}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    className="btn btn-primary mobile-action-btn"
                    onClick={closeAll}
                  >
                    Sign up
                  </Link>
                </>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  className="mobile-action-btn"
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
