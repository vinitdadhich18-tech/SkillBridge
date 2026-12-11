import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getJobApplications,
  updateApplicationStatus,
} from "../../api/applications.js";
import ApplicantCard from "../../components/ApplicantCard.jsx";
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { APPLICATION_STATUSES } from "../../utils/constants.js";
import { trapFocusInContainer } from "../../utils/focusTrap.js";
import { formatDate } from "../../utils/format.js";
import { isHttpUrl } from "../../utils/validators.js";
import "../../styles/StudentPages.css";
import "../../styles/RecruiterPages.css";

export default function Applicants() {
  const { jobId } = useParams();
  const [pageState, setPageState] = useState({ jobId, page: 1 });
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedApplication, setSelectedApplication] = useState(null);
  const drawerRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const previousDrawerFocusRef = useRef(null);
  const isDrawerOpen = Boolean(selectedApplication);

  const [result, setResult] = useState({
    key: null,
    applications: [],
    pagination: null,
    error: "",
  });

  const page = pageState.jobId === jobId ? pageState.page : 1;
  const requestKey = `${jobId}|${page}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const { applications, pagination, error } = result;

  useEffect(() => {
    let active = true;

    getJobApplications(jobId, { page, limit: 10 })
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
          error: err?.message || "Failed to load applicants.",
        });
      });

    return () => {
      active = false;
    };
  }, [jobId, page, requestKey]);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;

    previousDrawerFocusRef.current = document.activeElement;
    drawerCloseRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedApplication(null);
        return;
      }
      trapFocusInContainer(e, drawerRef.current);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousDrawerFocusRef.current?.focus?.();
      previousDrawerFocusRef.current = null;
    };
  }, [isDrawerOpen]);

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

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleApplications = applications.filter((item) => {
    if (statusFilter && item.status !== statusFilter) {
      return false;
    }
    if (!normalizedSearch) {
      return true;
    }
    const nameMatch = String(item.applicant?.name || "")
      .toLowerCase()
      .includes(normalizedSearch);
    const skillMatch = Array.isArray(item.applicant?.skills)
      ? item.applicant.skills.some((s) =>
          s.toLowerCase().includes(normalizedSearch)
        )
      : false;
    return nameMatch || skillMatch;
  });

  return (
    <main className="app-shell-main">
      <p>
        <Link to="/recruiter">&larr; Back to dashboard</Link>
      </p>

      <PageHeader
        title="Job Applicants"
        description="Review candidate profiles, resumes, and update application stages."
      />

      <section className="filters-card">
        <div className="applicants-toolbar" style={{ marginBottom: 0 }}>
          <div className="form-field">
            <label htmlFor="applicant-search" className="form-label">
              Search applicants
            </label>
            <input
              id="applicant-search"
              type="search"
              className="form-input"
              placeholder="Filter by candidate name or skill"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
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
              description="Try selecting a different status filter or clearing your search."
            />
          )}

        {!loading && !error && visibleApplications.length > 0 && (
          <div className="recruiter-table-wrap">
            <table className="recruiter-table">
              <thead>
                <tr>
                  <th scope="col">Candidate</th>
                  <th scope="col">Skills</th>
                  <th scope="col">Applied</th>
                  <th scope="col">Resume</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleApplications.map((application) => (
                  <ApplicantCard
                    key={application._id}
                    application={application}
                    onStatusChange={handleStatusChange}
                    onInspect={setSelectedApplication}
                    asTableRow
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <Pagination
            pagination={pagination}
            itemLabel="applicants"
            onPageChange={(nextPage) => setPageState({ jobId, page: nextPage })}
          />
        )}
      </div>

      {selectedApplication && (
        <div
          className="candidate-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedApplication(null);
            }
          }}
        >
          <aside
            ref={drawerRef}
            className="candidate-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Candidate details"
          >
            <div className="candidate-drawer-header">
              <div>
                <h2 style={{ margin: 0 }}>
                  {selectedApplication.applicant?.name || "Applicant"}
                </h2>
                {selectedApplication.applicant?.email && (
                  <p className="muted-text" style={{ margin: "4px 0 0" }}>
                    {selectedApplication.applicant.email}
                  </p>
                )}
              </div>
              <Button
                ref={drawerCloseRef}
                type="button"
                variant="secondary"
                onClick={() => setSelectedApplication(null)}
              >
                Close
              </Button>
            </div>

            <StatusBadge status={selectedApplication.status} />

            <p className="muted-text" style={{ margin: 0 }}>
              Applied on {formatDate(selectedApplication.createdAt)}
            </p>

            {Array.isArray(selectedApplication.applicant?.skills) &&
              selectedApplication.applicant.skills.length > 0 && (
                <div>
                  <h3 style={{ margin: "0 0 var(--space-2)", fontSize: "0.9375rem" }}>
                    Skills
                  </h3>
                  <ul className="tag-list">
                    {selectedApplication.applicant.skills.map((skill) => (
                      <li key={skill} className="tag-chip">
                        {skill}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {selectedApplication.coverLetter && (
              <div>
                <h3 style={{ margin: "0 0 var(--space-2)", fontSize: "0.9375rem" }}>
                  Cover letter
                </h3>
                <p className="job-description">{selectedApplication.coverLetter}</p>
              </div>
            )}

            {isHttpUrl(selectedApplication.resumeUrl) && (
              <a
                href={selectedApplication.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Open resume snapshot
              </a>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
