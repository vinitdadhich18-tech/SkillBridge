import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getJobApplications,
  updateApplicationStatus,
} from "../../api/applications.js";
import ApplicantCard from "../../components/ApplicantCard.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Spinner from "../../components/Spinner.jsx";
import { APPLICATION_STATUSES } from "../../utils/constants.js";

export default function Applicants() {
  const { jobId } = useParams();
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [result, setResult] = useState({
    key: null,
    applications: [],
    error: "",
  });

  const requestKey = `${jobId}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const { applications, error } = result;

  useEffect(() => {
    let active = true;

    getJobApplications(jobId)
      .then((data) => {
        if (!active) return;
        setResult({
          key: requestKey,
          applications: data.applications || [],
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          key: requestKey,
          applications: [],
          error: err?.message || "Failed to load applicants.",
        });
      });

    return () => {
      active = false;
    };
  }, [jobId, requestKey]);

  const handleStatusChange = async (applicationId, nextStatus) => {
    const data = await updateApplicationStatus(applicationId, nextStatus);
    const updated = data.application;
    if (!updated) return;

    setResult((prev) => ({
      ...prev,
      applications: prev.applications.map((item) =>
        item._id === applicationId
          ? {
              ...item,
              status: updated.status,
              updatedAt: updated.updatedAt || item.updatedAt,
            }
          : item
      ),
    }));
  };

  const visibleApplications = statusFilter
    ? applications.filter((item) => item.status === statusFilter)
    : applications;

  return (
    <main className="container">
      <p>
        <Link to="/recruiter">&larr; Back to dashboard</Link>
      </p>

      <section className="page-card">
        <div className="job-card-header">
          <div>
            <h1>Job Applicants</h1>
            <p className="muted-text">
              Review candidate profiles, resumes, and update application stages.
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="applicant-status-filter" className="form-label">
              Filter by status
            </label>
            <select
              id="applicant-status-filter"
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="jobs-results">
        {loading && <Spinner label="Loading applicants..." />}

        {!loading && error && (
          <ErrorMessage
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!loading && !error && applications.length === 0 && (
          <EmptyState
            title="No applicants yet"
            description="No students have applied to this job posting yet."
          />
        )}

        {!loading &&
          !error &&
          applications.length > 0 &&
          visibleApplications.length === 0 && (
            <EmptyState
              title="No applicants match this status"
              description="Try selecting a different status filter."
            />
          )}

        {!loading && !error && visibleApplications.length > 0 && (
          <div className="jobs-list">
            {visibleApplications.map((application) => (
              <ApplicantCard
                key={application._id}
                application={application}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
