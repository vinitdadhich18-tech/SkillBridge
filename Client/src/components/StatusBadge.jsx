const STATUS_CLASSES = {
  Applied: "status-applied",
  "Under Review": "status-under-review",
  Shortlisted: "status-shortlisted",
  Rejected: "status-rejected",
  Accepted: "status-accepted",
};

export default function StatusBadge({ status }) {
  const modifier = STATUS_CLASSES[status] || "";
  return <span className={`badge status-badge ${modifier}`.trim()}>{status}</span>;
}
