import { useRef, useState } from "react";
import Reveal from "../motion/Reveal.jsx";

const STUDENT_STEPS = [
  {
    step: "01",
    title: "Build your profile",
    detail: "Add your college, branch, graduation year, links, and technical skills.",
  },
  {
    step: "02",
    title: "Upload your resume (PDF)",
    detail: "Store a validated PDF resume ready to attach automatically on apply.",
  },
  {
    step: "03",
    title: "Get skill-matched roles",
    detail: "Compare your profile skills against live openings sorted by match percentage.",
  },
  {
    step: "04",
    title: "Apply & track status",
    detail: "Submit with an optional cover letter and follow status updates in real time.",
  },
];

const RECRUITER_STEPS = [
  {
    step: "01",
    title: "Publish a job",
    detail: "Define title, location, job type, experience level, required skills, and deadline.",
  },
  {
    step: "02",
    title: "Review applicants & resume snapshots",
    detail: "Inspect each candidate's skills and the exact PDF resume submitted at application time.",
  },
  {
    step: "03",
    title: "Update hiring stages",
    detail: "Move candidates cleanly through Applied, Under Review, Shortlisted, Accepted, or Rejected.",
  },
];

export default function HowItWorks() {
  const [activeTrack, setActiveTrack] = useState("student");
  const studentTabRef = useRef(null);
  const recruiterTabRef = useRef(null);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const nextTrack = activeTrack === "student" ? "recruiter" : "student";
      setActiveTrack(nextTrack);
      if (nextTrack === "student") {
        studentTabRef.current?.focus();
      } else {
        recruiterTabRef.current?.focus();
      }
    }
  };

  return (
    <section id="how-it-works" className="landing-section landing-section-light">
      <div className="container-wide">
        <Reveal as="div" className="section-header-row">
          <div>
            <p className="section-eyebrow">How SkillBridge works</p>
            <h2 className="section-title">Clear steps for both sides of hiring</h2>
          </div>

          <div
            role="tablist"
            aria-label="Workflow track"
            className="track-tablist"
          >
            <button
              ref={studentTabRef}
              type="button"
              role="tab"
              id="tab-student-track"
              aria-selected={activeTrack === "student"}
              aria-controls="panel-student-track"
              className={`track-tab ${activeTrack === "student" ? "is-active" : ""}`}
              onClick={() => setActiveTrack("student")}
              onKeyDown={handleKeyDown}
            >
              For Students
            </button>
            <button
              ref={recruiterTabRef}
              type="button"
              role="tab"
              id="tab-recruiter-track"
              aria-selected={activeTrack === "recruiter"}
              aria-controls="panel-recruiter-track"
              className={`track-tab ${activeTrack === "recruiter" ? "is-active" : ""}`}
              onClick={() => setActiveTrack("recruiter")}
              onKeyDown={handleKeyDown}
            >
              For Recruiters
            </button>
          </div>
        </Reveal>

        <div className="timeline-panels">
          <div
            role="tabpanel"
            id="panel-student-track"
            aria-labelledby="tab-student-track"
            className={`timeline-panel ${activeTrack === "student" ? "is-active" : ""}`}
          >
            <ol className="timeline-list">
              {STUDENT_STEPS.map((item) => (
                <li key={item.step} className="timeline-item">
                  <span className="timeline-step-badge">{item.step}</span>
                  <div>
                    <h3 className="timeline-item-title">{item.title}</h3>
                    <p className="timeline-item-desc">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div
            role="tabpanel"
            id="panel-recruiter-track"
            aria-labelledby="tab-recruiter-track"
            className={`timeline-panel ${activeTrack === "recruiter" ? "is-active" : ""}`}
          >
            <ol className="timeline-list">
              {RECRUITER_STEPS.map((item) => (
                <li key={item.step} className="timeline-item">
                  <span className="timeline-step-badge">{item.step}</span>
                  <div>
                    <h3 className="timeline-item-title">{item.title}</h3>
                    <p className="timeline-item-desc">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
