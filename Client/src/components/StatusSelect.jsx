import { APPLICATION_STATUSES } from "../utils/constants.js";

export default function StatusSelect({
  id,
  value,
  applicantName = "applicant",
  disabled = false,
  onChange,
}) {
  return (
    <select
      id={id}
      className="form-input status-select"
      aria-label={`Status for ${applicantName}`}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {APPLICATION_STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}
