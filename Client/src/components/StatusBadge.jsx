import Chip from "./ui/Chip.jsx";

const STATUS_VARIANTS = {
  Applied: "info",
  "Under Review": "neutral",
  Shortlisted: "warning",
  Rejected: "danger",
  Accepted: "success",
};

const STATUS_CLASSES = {
  Applied: "status-applied",
  "Under Review": "status-under-review",
  Shortlisted: "status-shortlisted",
  Rejected: "status-rejected",
  Accepted: "status-accepted",
};

export default function StatusBadge({ status }) {
  const variant = STATUS_VARIANTS[status] || "neutral";
  const modifier = STATUS_CLASSES[status] || "";
  return (
    <Chip variant={variant} className={`badge status-badge ${modifier}`.trim()}>
      {status}
    </Chip>
  );
}
