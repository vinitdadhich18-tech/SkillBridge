import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createJob, getJobById, updateJob } from "../../api/jobs.js";
import { useAuth } from "../../auth/useAuth.js";
import Button from "../../components/Button.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import FormField from "../../components/FormField.jsx";
import Spinner from "../../components/Spinner.jsx";
import TagInput from "../../components/TagInput.jsx";
import { EXPERIENCE_LEVELS, JOB_TYPES } from "../../utils/constants.js";
import { toDateTimeLocalValue, toIsoUtcString } from "../../utils/format.js";
import { validateJobForm } from "../../utils/validators.js";

function JobFormFields({ initialJob, isEdit, jobId }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState(initialJob?.title || "");
  const [company, setCompany] = useState(initialJob?.company || "");
  const [location, setLocation] = useState(initialJob?.location || "");
  const [jobType, setJobType] = useState(initialJob?.jobType || JOB_TYPES[0]);
  const [salary, setSalary] = useState(initialJob?.salary || "");
  const [experienceLevel, setExperienceLevel] = useState(
    initialJob?.experienceLevel || EXPERIENCE_LEVELS[0]
  );
  const [deadline, setDeadline] = useState(
    initialJob?.deadline ? toDateTimeLocalValue(initialJob.deadline) : ""
  );
  const [description, setDescription] = useState(initialJob?.description || "");
  const [skillsRequired, setSkillsRequired] = useState(
    Array.isArray(initialJob?.skillsRequired) ? initialJob.skillsRequired : []
  );
  const [requirements, setRequirements] = useState(
    Array.isArray(initialJob?.requirements) ? initialJob.requirements : []
  );

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setServerError("");
    const errors = validateJobForm({
      title,
      company,
      location,
      jobType,
      salary,
      description,
      experienceLevel,
      deadline,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      jobType,
      salary: salary.trim(),
      description: description.trim(),
      experienceLevel,
      deadline: toIsoUtcString(deadline),
      skillsRequired,
      requirements,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateJob(jobId, payload);
      } else {
        await createJob(payload);
      }
      navigate("/recruiter", { replace: true });
    } catch (err) {
      setServerError(err?.message || "Failed to save job posting.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-card">
      <h1>{isEdit ? "Edit Job Posting" : "Post a New Job"}</h1>
      <p className="muted-text">
        {isEdit
          ? "Update the details of your job listing."
          : "Publish an opening for SkillBridge students."}
      </p>

      {serverError && (
        <div className="alert-error" role="alert" aria-live="polite">
          {serverError}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField id="job-title" label="Job title" error={fieldErrors.title}>
          <input
            id="job-title"
            type="text"
            className="form-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            required
          />
        </FormField>

        <FormField id="job-company" label="Company" error={fieldErrors.company}>
          <input
            id="job-company"
            type="text"
            className="form-input"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            aria-invalid={Boolean(fieldErrors.company)}
            required
          />
        </FormField>

        <FormField id="job-location" label="Location" error={fieldErrors.location}>
          <input
            id="job-location"
            type="text"
            className="form-input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-invalid={Boolean(fieldErrors.location)}
            required
          />
        </FormField>

        <FormField id="job-type" label="Job type" error={fieldErrors.jobType}>
          <select
            id="job-type"
            className="form-input"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            aria-invalid={Boolean(fieldErrors.jobType)}
          >
            {JOB_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="job-experience"
          label="Experience level"
          error={fieldErrors.experienceLevel}
        >
          <select
            id="job-experience"
            className="form-input"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            aria-invalid={Boolean(fieldErrors.experienceLevel)}
          >
            {EXPERIENCE_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="job-salary" label="Salary" error={fieldErrors.salary}>
          <input
            id="job-salary"
            type="text"
            className="form-input"
            placeholder="e.g., $90,000 - $110,000"
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
            aria-invalid={Boolean(fieldErrors.salary)}
            required
          />
        </FormField>

        <FormField
          id="job-deadline"
          label="Application deadline"
          error={fieldErrors.deadline}
        >
          <input
            id="job-deadline"
            type="datetime-local"
            className="form-input"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            aria-invalid={Boolean(fieldErrors.deadline)}
            required
          />
        </FormField>

        <FormField
          id="job-description"
          label="Description"
          error={fieldErrors.description}
        >
          <textarea
            id="job-description"
            rows={4}
            className="form-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={Boolean(fieldErrors.description)}
            required
          />
        </FormField>

        <TagInput
          id="job-skills"
          label="Required skills"
          tags={skillsRequired}
          onChange={setSkillsRequired}
          placeholder="Add a required skill"
        />

        <TagInput
          id="job-requirements"
          label="Requirements"
          tags={requirements}
          onChange={setRequirements}
          maxLength={200}
          placeholder="Add a requirement"
        />

        <div className="hero-actions">
          <Button type="submit" disabled={submitting}>
            {submitting
              ? "Saving..."
              : isEdit
                ? "Save changes"
                : "Publish job"}
          </Button>
          <Link to="/recruiter" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}

export default function JobForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const isEdit = Boolean(id);

  const [fetchState, setFetchState] = useState({
    loadedId: null,
    job: null,
    error: "",
  });

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;

    getJobById(id)
      .then((data) => {
        if (!active) return;
        const fetched = data.job;
        const ownerId =
          typeof fetched?.createdBy === "object"
            ? fetched.createdBy?._id
            : fetched?.createdBy;

        if (fetched && user?.id && ownerId && ownerId !== user.id) {
          setFetchState({
            loadedId: id,
            job: null,
            error: "You are not authorized to edit this job.",
          });
          return;
        }

        setFetchState({ loadedId: id, job: fetched, error: "" });
      })
      .catch((err) => {
        if (!active) return;
        setFetchState({
          loadedId: id,
          job: null,
          error: err?.message || "Failed to load job.",
        });
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, user?.id]);

  if (!isEdit) {
    return (
      <main className="container">
        <JobFormFields key="create" initialJob={null} isEdit={false} />
      </main>
    );
  }

  const loading = fetchState.loadedId !== id;

  if (loading) {
    return (
      <main className="container">
        <Spinner label="Loading job..." />
      </main>
    );
  }

  if (fetchState.error || !fetchState.job) {
    return (
      <main className="container">
        <section className="page-card">
          <ErrorMessage message={fetchState.error || "Job not found"} />
          <p>
            <Link to="/recruiter">Back to dashboard</Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <JobFormFields
        key={fetchState.job._id}
        initialJob={fetchState.job}
        isEdit
        jobId={id}
      />
    </main>
  );
}
