import { Link } from "react-router-dom";
import Reveal from "../motion/Reveal.jsx";

export default function SplitCards() {
  return (
    <section className="landing-section landing-section-light">
      <div className="container-wide split-grid">
        <Reveal as="article" id="for-students" className="split-card split-card-dark" delay={0}>
          <div className="split-card-glow" aria-hidden="true" />
          <p className="split-eyebrow">For students</p>
          <h2 className="split-heading">For Students</h2>
          <p className="split-lead">
            Find your next internship or job. Build a complete profile, upload
            your PDF resume, discover skill-matched roles, and track every
            application status.
          </p>

          <div className="split-actions">
            <Link to="/signup?role=student" className="btn-hero-lime">
              Create student account &rarr;
            </Link>
            <Link to="/jobs" className="split-secondary-link">
              Browse jobs
            </Link>
          </div>

          <div className="split-preview" aria-hidden="true">
            <div className="split-preview-header">
              <span>Matched to your skills</span>
              <span className="example-tag">Example</span>
            </div>
            <div className="preview-job-card">
              <div className="preview-job-top">
                <strong>Frontend Intern</strong>
                <span className="preview-match-pill">100% match</span>
              </div>
              <p className="preview-job-meta">Northwind Labs &bull; Remote</p>
              <div className="preview-tags">
                <span>React</span>
                <span>JavaScript</span>
                <span>CSS</span>
              </div>
            </div>
            <div className="preview-job-card">
              <div className="preview-job-top">
                <strong>Backend Node.js Developer</strong>
                <span className="preview-match-pill">75% match</span>
              </div>
              <p className="preview-job-meta">Harborline Tech &bull; Bengaluru</p>
              <div className="preview-tags">
                <span>Node.js</span>
                <span>MongoDB</span>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal as="article" id="for-recruiters" className="split-card split-card-light" delay={100}>
          <p className="split-eyebrow">For recruiters</p>
          <h2 className="split-heading">For Recruiters</h2>
          <p className="split-lead">
            Find your next hire. Publish structured job openings, review
            applicants with stored resume snapshots, and move candidates through
            hiring stages.
          </p>

          <div className="split-actions">
            <Link to="/signup?role=recruiter" className="btn-obsidian-pill">
              Start hiring &rarr;
            </Link>
            <a href="#how-it-works" className="split-secondary-link">
              See how it works
            </a>
          </div>

          <div className="split-preview split-preview-light" aria-hidden="true">
            <div className="split-preview-header">
              <span>Applicant pipeline</span>
              <span className="example-tag">Example</span>
            </div>
            <div className="preview-table">
              <div className="preview-table-row preview-table-head">
                <span>Candidate</span>
                <span>Skills</span>
                <span>Status</span>
              </div>
              <div className="preview-table-row">
                <span>Aarav Mehta</span>
                <span>React, Node.js</span>
                <span className="preview-status preview-status-shortlisted">Shortlisted</span>
              </div>
              <div className="preview-table-row">
                <span>Priya Nair</span>
                <span>MongoDB, Express</span>
                <span className="preview-status preview-status-applied">Applied</span>
              </div>
              <div className="preview-table-row">
                <span>Rohan Das</span>
                <span>TypeScript, SQL</span>
                <span className="preview-status preview-status-accepted">Accepted</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
