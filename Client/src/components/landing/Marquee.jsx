// Option B (illustrative fictional wordmarks) per Section 7 policy
const ILLUSTRATIVE_EMPLOYERS = [
  "Northwind Labs",
  "Acme Robotics",
  "Bluepine Systems",
  "Harborline Tech",
  "Kestrel Data",
  "Cinder Cloud",
];

export default function Marquee() {
  // Repeat 4x per half-track (~4416px) so 3840px viewports stay gap-free
  const halfTrack = [
    ...ILLUSTRATIVE_EMPLOYERS,
    ...ILLUSTRATIVE_EMPLOYERS,
    ...ILLUSTRATIVE_EMPLOYERS,
    ...ILLUSTRATIVE_EMPLOYERS,
  ];
  const repeated = [...halfTrack, ...halfTrack];

  return (
    <section className="marquee-section" aria-label="Example employers">
      <div className="container-wide">
        <p className="marquee-eyebrow">
          <span className="marquee-dot" aria-hidden="true" />
          Example employers — illustrative
        </p>
      </div>

      <div className="marquee-viewport" aria-hidden="true">
        <div className="marquee-track">
          {repeated.map((name, index) => (
            <div key={`${name}-${index}`} className="marquee-item">
              <div className="marquee-tile">{name}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
