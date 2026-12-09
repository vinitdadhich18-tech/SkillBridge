import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import Button from "./Button.jsx";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  const renderLinks = () => {
    if (!isAuthenticated) {
      return (
        <>
          <NavLink to="/jobs" className="nav-item" onClick={closeMenu}>
            Jobs
          </NavLink>
          <NavLink to="/login" className="nav-item" onClick={closeMenu}>
            Log in
          </NavLink>
          <NavLink to="/signup" className="nav-item" onClick={closeMenu}>
            Sign up
          </NavLink>
        </>
      );
    }

    if (user?.role === "recruiter") {
      return (
        <>
          <NavLink to="/recruiter" end className="nav-item" onClick={closeMenu}>
            Dashboard
          </NavLink>
          <NavLink to="/recruiter/jobs/new" className="nav-item" onClick={closeMenu}>
            Post job
          </NavLink>
          <Button type="button" variant="secondary" onClick={handleLogout}>
            Logout
          </Button>
        </>
      );
    }

    return (
      <>
        <NavLink to="/student" end className="nav-item" onClick={closeMenu}>
          Dashboard
        </NavLink>
        <NavLink to="/student/jobs" className="nav-item" onClick={closeMenu}>
          Jobs
        </NavLink>
        <NavLink to="/student/recommended" className="nav-item" onClick={closeMenu}>
          Recommended
        </NavLink>
        <NavLink to="/student/applications" className="nav-item" onClick={closeMenu}>
          Applications
        </NavLink>
        <NavLink to="/student/profile" className="nav-item" onClick={closeMenu}>
          Profile
        </NavLink>
        <Button type="button" variant="secondary" onClick={handleLogout}>
          Logout
        </Button>
      </>
    );
  };

  return (
    <header className="site-header">
      <div className="navbar-inner container">
        <Link to="/" className="brand-link" onClick={closeMenu}>
          SkillBridge
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        <nav
          id="primary-navigation"
          aria-label="Primary navigation"
          className={`navbar-links ${menuOpen ? "is-open" : ""}`}
        >
          {renderLinks()}
        </nav>
      </div>
    </header>
  );
}
