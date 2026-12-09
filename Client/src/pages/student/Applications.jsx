import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyApplications } from "../../api/applications.js";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDate } from "../../utils/format.js";
import { isHttpUrl } from "../../utils/validators.js";

export default function StudentApplications() {
  const [page, setPage] = useState(1);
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

  return (
    <main className="container">
      <section className="page-card">
        <h1>My Applications</h1>
        <p className="muted-text">
          Track the status of every job application you have submitted.
        </p>
      </section>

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

        {!loading && !error && applications.length > 0 && (
          <>
            <div className="jobs-list">
              {applications.map((appItem) => {
              const resumeHref = isHttpUrl(appItem.resumeUrl)
                ? appItem.resumeUrl
                : null;

              return (
                <article key={appItem._id} className="page-card">
                  <div className="job-card-header">
                    <div>
                      {appItem.job ? (
                        <>
                          <h2 className="job-card-title">
                            <Link to={`/jobs/${appItem.job._id}`}>
                              {appItem.job.title}
                            </Link>
                          </h2>
                          <p className="muted-text">
                            {appItem.job.company} &bull; {appItem.job.location}
                          </p>
                        </>
                      ) : (
                        <h2 className="job-card-title">Job no longer available</h2>
                      )}
                    </div>

                    <StatusBadge status={appItem.status} />
                  </div>

                  {appItem.coverLetter && (
                    <p className="job-description">{appItem.coverLetter}</p>
                  )}

                  <div className="job-card-footer">
                    <span className="muted-text">
                      Applied on {formatDate(appItem.createdAt)}
                    </span>
                    {resumeHref && (
                      <a
                        href={resumeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View submitted resume
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination
            pagination={pagination}
            itemLabel="applications"
            onPageChange={setPage}
          />
          </>
        )}
      </div>
    </main>
  );
}
