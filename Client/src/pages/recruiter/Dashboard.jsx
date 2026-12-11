import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteJob, getMyJobs } from "../../api/jobs.js";
import Button from "../../components/Button.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import Chip from "../../components/ui/Chip.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { formatDate, isDeadlineExpired } from "../../utils/format.js";
import "../../styles/StudentPages.css";
import "../../styles/RecruiterPages.css";

export default function RecruiterDashboard() {
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({
    key: null,
    jobs: [],
    pagination: null,
    error: "",
  });

  const [jobToDelete, setJobToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  const requestKey = `${page}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const { jobs, pagination, error } = result;

  useEffect(() => {
    let active = true;

    getMyJobs({ page, limit: 10 })
      .then((data) => {
        if (!active) return;
        setResult({
          key: requestKey,
          jobs: data.jobs || [],
          pagination: data.pagination || null,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          key: requestKey,
          jobs: [],
          pagination: null,
          error: err?.message || "Failed to load your job postings.",
        });
      });

    return () => {
      active = false;
    };
  }, [page, requestKey]);

  const handleConfirmDelete = async () => {
    if (!jobToDelete || deleting) return;
    setDeleting(true);
    setActionError("");

    try {
      await deleteJob(jobToDelete._id);
      setJobToDelete(null);
      if (jobs.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      setActionError(err?.message || "Failed to delete job.");
      setJobToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalPosted = pagination?.totalJobs ?? jobs.length;
  const openOnPage = jobs.filter((job) => !isDeadlineExpired(job.deadline)).length;
  const expiredOnPage = jobs.length - openOnPage;

  return (
    <main className="app-shell-main">
      <PageHeader
        title="Recruiter Dashboard"
        description="Hiring workspace — manage your job postings and review student applicants."
        action={
          <Link to="/recruiter/jobs/new" className="btn btn-primary">
            Post new job
          </Link>
        }
      />

      {!loading && !error && jobs.length > 0 && (
        <section className="recruiter-stats-grid" aria-label="Workspace overview">
          <div className="recruiter-stat-tile">
            <p className="recruiter-stat-label">Total jobs posted</p>
            <p className="recruiter-stat-value">{totalPosted}</p>
          </div>
          <div className="recruiter-stat-tile">
            <p className="recruiter-stat-label">Open (this page)</p>
            <p className="recruiter-stat-value">{openOnPage}</p>
          </div>
          <div className="recruiter-stat-tile">
            <p className="recruiter-stat-label">Expired (this page)</p>
            <p className="recruiter-stat-value">{expiredOnPage}</p>
          </div>
        </section>
      )}

      <div className="jobs-results">
        {actionError && <ErrorMessage message={actionError} />}

        {loading && <Spinner label="Loading your jobs..." />}

        {!loading && error && (
          <ErrorMessage
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!loading && !error && jobs.length === 0 && (
          <EmptyState
            title="Post your first job"
            description="You have not posted any job openings yet."
            action={
              <Link to="/recruiter/jobs/new" className="btn btn-primary">
                Create a job posting
              </Link>
            }
          />
        )}

        {!loading && !error && jobs.length > 0 && (
          <div className="recruiter-table-wrap">
            <table className="recruiter-table">
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Type &amp; Location</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => {
                  const expired = isDeadlineExpired(job.deadline);
                  return (
                    <tr key={job._id}>
                      <td data-label="Job">
                        <h2
                          className="job-card-title"
                          style={{ fontSize: "1rem", margin: 0 }}
                        >
                          {job.title}
                        </h2>
                        <p
                          className="muted-text"
                          style={{ margin: "2px 0 0", fontSize: "0.875rem" }}
                        >
                          {job.company}
                        </p>
                      </td>

                      <td data-label="Type & Location">
                        <span className="muted-text">
                          {job.jobType} &bull; {job.location}
                        </span>
                      </td>

                      <td data-label="Deadline">
                        <span className="muted-text">
                          Deadline: {formatDate(job.deadline)}
                        </span>
                      </td>

                      <td data-label="Status">
                        <Chip
                          variant={expired ? "danger" : "success"}
                          className={`badge ${
                            expired ? "status-rejected" : "status-accepted"
                          }`}
                        >
                          {expired ? "Expired" : "Open"}
                        </Chip>
                      </td>

                      <td data-label="Actions">
                        <div className="recruiter-row-actions">
                          <Link
                            to={`/recruiter/jobs/${job._id}/applicants`}
                            className="btn btn-primary"
                          >
                            View applicants
                          </Link>
                          <Link
                            to={`/recruiter/jobs/${job._id}/edit`}
                            className="btn btn-secondary"
                          >
                            Edit
                          </Link>
                          <Button
                            type="button"
                            variant="danger"
                            onClick={() => {
                              setActionError("");
                              setJobToDelete(job);
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <Pagination
            pagination={pagination}
            itemLabel="jobs"
            onPageChange={setPage}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(jobToDelete)}
        title="Delete job posting?"
        description={
          jobToDelete
            ? `Deleting "${jobToDelete.title}" permanently removes the job. Existing student applications will remain in history as "Job no longer available", and their status can no longer be updated.`
            : ""
        }
        confirmLabel="Delete job"
        pending={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setJobToDelete(null)}
      />
    </main>
  );
}
