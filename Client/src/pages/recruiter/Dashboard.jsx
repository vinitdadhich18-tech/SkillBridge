import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteJob, getMyJobs } from "../../api/jobs.js";
import Button from "../../components/Button.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { formatDate, isDeadlineExpired } from "../../utils/format.js";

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

  return (
    <main className="container">
      <section className="page-card">
        <div className="job-card-header">
          <div>
            <h1>Recruiter Dashboard</h1>
            <p className="muted-text">
              Manage your posted jobs, review applicants, and update hiring
              status.
            </p>
          </div>
          <Link to="/recruiter/jobs/new" className="btn btn-primary">
            Post new job
          </Link>
        </div>
      </section>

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
          <div className="jobs-list">
            {jobs.map((job) => {
              const expired = isDeadlineExpired(job.deadline);
              return (
                <article key={job._id} className="page-card">
                  <div className="job-card-header">
                    <div>
                      <h2 className="job-card-title">{job.title}</h2>
                      <p className="muted-text">
                        {job.company} &bull; {job.location} &bull; {job.jobType}
                      </p>
                    </div>
                    <span
                      className={`badge ${expired ? "status-rejected" : "status-accepted"}`}
                    >
                      {expired ? "Expired" : "Open"}
                    </span>
                  </div>

                  <p className="muted-text">
                    Deadline: {formatDate(job.deadline)}
                  </p>

                  <div className="hero-actions">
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
                </article>
              );
            })}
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
