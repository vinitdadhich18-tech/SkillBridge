import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyApplications } from "../../api/applications.js";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { APPLICATION_STATUSES } from "../../utils/constants.js";
import { formatDate } from "../../utils/format.js";
import { isHttpUrl } from "../../utils/validators.js";
import "../../styles/StudentPages.css";

export default function StudentApplications() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({
    key: null,
    applications: [],
    pagination: null,
    error: "",
  });

  const requestKey = `${page}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const { applications, pagination, error } = result;

  useEffect(() => {
    let active = true;

    getMyApplications({ page, limit: 10 })
      .then((data) => {
        if (!active) return;
        setResult({
          key: requestKey,
          applications: data.applications || [],
          pagination: data.pagination || null,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          key: requestKey,
          applications: [],
          pagination: null,
          error: err?.message || "Failed to load applications.",
        });
      });

    return () => {
      active = false;
    };
  }, [page, requestKey]);

  const visibleApplications = statusFilter
    ? applications.filter((item) => item.status === statusFilter)
    : applications;

  return (
    <main className="app-shell-main">
      <PageHeader
        title="My Applications"
        description="Track the status of every job application you have submitted."
        action={
          <div className="form-field">
            <label htmlFor="student-app-status-filter" className="form-label">
              Filter by status
            </label>
            <select
              id="student-app-status-filter"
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
        }
      />

      <div className="jobs-results">
        {loading && <Spinner label="Loading applications..." />}

        {!loading && error && (
          <ErrorMessage
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!loading && !error && applications.length === 0 && (
          <EmptyState
            title="No applications yet"
            description="You have not applied to any jobs yet."
            action={
              <Link to="/student/jobs" className="btn btn-primary">
                Browse jobs
              </Link>
            }
          />
        )}

        {!loading &&
          !error &&
          applications.length > 0 &&
          visibleApplications.length === 0 && (
            <EmptyState
              title="No applications match this status"
              description="Try selecting a different status filter."
            />
          )}

        {!loading && !error && visibleApplications.length > 0 && (
          <div className="apps-table-wrap">
            <table className="apps-table">
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Company &amp; Location</th>
                  <th scope="col">Status</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Resume</th>
                </tr>
              </thead>
              <tbody>
                {visibleApplications.map((appItem) => {
                  const resumeHref = isHttpUrl(appItem.resumeUrl)
                    ? appItem.resumeUrl
                    : null;

                  return (
                    <tr key={appItem._id}>
                      <td data-label="Role">
                        {appItem.job ? (
                          <h2 className="job-card-title" style={{ fontSize: "1rem", margin: 0 }}>
                            <Link to={`/jobs/${appItem.job._id}`}>
                              {appItem.job.title}
                            </Link>
                          </h2>
                        ) : (
                          <h2 className="job-card-title" style={{ fontSize: "1rem", margin: 0 }}>
                            Job no longer available
                          </h2>
                        )}
                        {appItem.coverLetter && (
                          <p className="muted-text" style={{ margin: "4px 0 0", fontSize: "0.875rem" }}>
                            {appItem.coverLetter}
                          </p>
                        )}
                      </td>

                      <td data-label="Company & Location">
                        {appItem.job ? (
                          <span className="muted-text">
                            {appItem.job.company} &bull; {appItem.job.location}
                          </span>
                        ) : (
                          <span className="muted-text">&mdash;</span>
                        )}
                      </td>

                      <td data-label="Status">
                        <StatusBadge status={appItem.status} />
                      </td>

                      <td data-label="Submitted">
                        <span className="muted-text">
                          Applied on {formatDate(appItem.createdAt)}
                        </span>
                      </td>

                      <td data-label="Resume">
                        {resumeHref ? (
                          <a
                            href={resumeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View submitted resume
                          </a>
                        ) : (
                          <span className="muted-text">&mdash;</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <Pagination
            pagination={pagination}
            itemLabel="applications"
            onPageChange={setPage}
          />
        )}
      </div>
    </main>
  );
}
