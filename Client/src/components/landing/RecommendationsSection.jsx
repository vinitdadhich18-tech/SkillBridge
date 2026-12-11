import { Link } from "react-router-dom";
import Reveal from "../motion/Reveal.jsx";

export default function RecommendationsSection() {
  return (
    <section className="landing-section landing-section-muted">
      <div className="container-wide rec-showcase-grid">
        <Reveal as="div">
          <p className="section-eyebrow">Skill-based matching</p>
          <h2 className="section-title">
            Roles ranked by the skills you actually have
          </h2>
          <p className="section-copy">
            SkillBridge compares the skills saved on your student profile
            against each job&apos;s required skills list (case-insensitively),
            computes your match percentage, filters out zero-match postings, and
            sorts highest match first.
          </p>
          <Link to="/student/recommended" className="btn-obsidian-pill">
            Explore recommendations
          </Link>
        </Reveal>

        <Reveal as="div" className="rec-diagram" delay={100} aria-hidden="true">
          <div className="rec-diagram-box">
            <p className="rec-diagram-label">Your profile skills</p>
            <div className="preview-tags">
              <span className="tag-highlighted">React</span>
              <span className="tag-highlighted">Node.js</span>
              <span className="tag-highlighted">MongoDB</span>
              <span>Git</span>
            </div>
          </div>

          <div className="rec-diagram-connector">&darr;</div>

          <div className="rec-diagram-box">
            <div className="preview-job-top">
              <strong>Full-Stack Intern</strong>
              <span className="preview-match-pill">100% match</span>
            </div>
            <p className="preview-job-meta">
              Requires: React, Node.js, MongoDB
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
