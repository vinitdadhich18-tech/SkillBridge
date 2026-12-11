import Reveal from "../motion/Reveal.jsx";

const STATUS_FLOW = [
  { label: "Applied", note: "Resume snapshot locked" },
  { label: "Under Review", note: "Recruiter screening" },
  { label: "Shortlisted", note: "Selected for next round" },
  { label: "Accepted / Rejected", note: "Final decision recorded" },
];

export default function TrackingWorkflow() {
  return (
    <section className="landing-section landing-section-dark">
      <div className="container-wide">
        <Reveal as="div">
          <p className="section-eyebrow section-eyebrow-lime">
            Application tracking
          </p>
          <h2 className="section-title section-title-light">
            One transparent pipeline from application to decision
          </h2>
          <p className="section-copy section-copy-light">
            Students see every status update in their application history, and
            recruiters manage every candidate from a single applicant table.
          </p>
        </Reveal>

        <Reveal as="ol" className="status-pipeline" delay={100}>
          {STATUS_FLOW.map((stage, index) => (
            <li key={stage.label} className="pipeline-step">
              <span className="pipeline-index">0{index + 1}</span>
              <strong className="pipeline-label">{stage.label}</strong>
              <span className="pipeline-note">{stage.note}</span>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
