import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as authApi from "../../api/auth.js";
import { useAuth } from "../../auth/useAuth.js";
import Button from "../../components/Button.jsx";
import FileUpload from "../../components/FileUpload.jsx";
import FormField from "../../components/FormField.jsx";
import TagInput from "../../components/TagInput.jsx";
import Card from "../../components/ui/Card.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import {
  PROFILE_PICTURE_ACCEPT,
  PROFILE_PICTURE_ALLOWED_TYPES,
  PROFILE_PICTURE_MAX_BYTES,
  RESUME_ACCEPT,
  RESUME_ALLOWED_TYPES,
  RESUME_MAX_BYTES,
} from "../../utils/constants.js";
import { isHttpUrl, validateProfile } from "../../utils/validators.js";
import "../../styles/StudentPages.css";

function getInitials(name) {
  const parts = String(name || "S")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "S";
}

export default function StudentProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  const [bio, setBio] = useState(user?.bio || "");
  const [college, setCollege] = useState(user?.college || "");
  const [branch, setBranch] = useState(user?.branch || "");
  const [graduationYear, setGraduationYear] = useState(
    user?.graduationYear ? String(user.graduationYear) : ""
  );
  const [github, setGithub] = useState(user?.github || "");
  const [linkedin, setLinkedin] = useState(user?.linkedin || "");
  const [portfolio, setPortfolio] = useState(user?.portfolio || "");
  const [skills, setSkills] = useState(
    Array.isArray(user?.skills) ? user.skills : []
  );

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (saving || redirecting) {
      return;
    }
    setServerError("");
    setSuccessMessage("");

    const errors = validateProfile({
      bio,
      college,
      branch,
      graduationYear,
      github,
      linkedin,
      portfolio,
      skills,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      bio: bio.trim(),
      college: college.trim(),
      branch: branch.trim(),
      github: github.trim(),
      linkedin: linkedin.trim(),
      portfolio: portfolio.trim(),
      skills,
    };

    const trimmedGrad = graduationYear.trim();
    if (trimmedGrad !== "") {
      payload.graduationYear = Number(trimmedGrad);
    }

    setSaving(true);
    try {
      const data = await authApi.updateProfile(payload);
      updateUser(data.user);
      setSuccessMessage("Profile updated successfully!");
      setRedirecting(true);
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = setTimeout(() => {
        navigate("/student", { replace: true });
      }, 2000);
    } catch (err) {
      setServerError(err?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (file) => {
    const data = await authApi.uploadResume(file);
    updateUser(data.user);
    return data.message || "Resume uploaded successfully.";
  };

  const handlePictureUpload = async (file) => {
    const data = await authApi.uploadProfilePicture(file);
    updateUser(data.user);
    return data.message || "Profile picture uploaded successfully.";
  };

  const resumeUrl = isHttpUrl(user?.resume?.url) ? user.resume.url : null;
  const pictureUrl = isHttpUrl(user?.profilePicture?.url)
    ? user.profilePicture.url
    : null;
  const githubUrl = isHttpUrl(user?.github) ? user.github : null;
  const linkedinUrl = isHttpUrl(user?.linkedin) ? user.linkedin : null;
  const portfolioUrl = isHttpUrl(user?.portfolio) ? user.portfolio : null;

  const academicSummary = [user?.college, user?.branch, user?.graduationYear]
    .filter(Boolean)
    .join(" • ");

  return (
    <main className="app-shell-main">
      <PageHeader
        title="Student Profile"
        description="Keep your academic details, links, skills, and resume up to date."
      />

      <section className="profile-hero-header">
        {pictureUrl ? (
          <img
            src={pictureUrl}
            alt={`${user?.name || "Student"} profile picture`}
            className="profile-avatar-circle"
          />
        ) : (
          <div className="profile-avatar-fallback" aria-hidden="true">
            {getInitials(user?.name)}
          </div>
        )}

        <div>
          <h2 style={{ margin: 0 }}>{user?.name || "Student"}</h2>
          {academicSummary && (
            <p className="muted-text" style={{ margin: "4px 0 0" }}>
              {academicSummary}
            </p>
          )}
          {(githubUrl || linkedinUrl || portfolioUrl) && (
            <div className="profile-links-row">
              {githubUrl && (
                <a href={githubUrl} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              )}
              {linkedinUrl && (
                <a href={linkedinUrl} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              )}
              {portfolioUrl && (
                <a href={portfolioUrl} target="_blank" rel="noopener noreferrer">
                  Portfolio
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="profile-layout">
        <Card as="section">
          {serverError && (
            <div className="alert-error" role="alert" aria-live="polite">
              {serverError}
            </div>
          )}

          {successMessage && (
            <div className="profile-success-banner" role="status" aria-live="polite">
              <svg
                className="profile-success-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <div>
                <p className="profile-success-title">{successMessage}</p>
                <p className="profile-success-subtext">
                  Returning to your dashboard...
                </p>
              </div>
            </div>
          )}

          <form className="form-stack" onSubmit={handleProfileSubmit} noValidate>
            <fieldset className="profile-fieldset">
              <legend>About</legend>
              <FormField id="profile-bio" label="Bio" error={fieldErrors.bio}>
                <textarea
                  id="profile-bio"
                  rows={3}
                  className="form-input"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.bio)}
                  aria-describedby={
                    fieldErrors.bio ? "profile-bio-error" : undefined
                  }
                />
              </FormField>
            </fieldset>

            <fieldset className="profile-fieldset">
              <legend>Education</legend>
              <FormField
                id="profile-college"
                label="College"
                error={fieldErrors.college}
              >
                <input
                  id="profile-college"
                  type="text"
                  className="form-input"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.college)}
                />
              </FormField>

              <FormField
                id="profile-branch"
                label="Branch"
                error={fieldErrors.branch}
              >
                <input
                  id="profile-branch"
                  type="text"
                  className="form-input"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.branch)}
                />
              </FormField>

              <FormField
                id="profile-grad-year"
                label="Graduation year"
                error={fieldErrors.graduationYear}
              >
                <input
                  id="profile-grad-year"
                  type="number"
                  inputMode="numeric"
                  className="form-input"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.graduationYear)}
                />
              </FormField>
            </fieldset>

            <fieldset className="profile-fieldset">
              <legend>Skills</legend>
              <TagInput
                id="profile-skills"
                label="Skills"
                tags={skills}
                onChange={setSkills}
              />
            </fieldset>

            <fieldset className="profile-fieldset">
              <legend>Links</legend>
              <FormField
                id="profile-github"
                label="GitHub URL"
                error={fieldErrors.github}
              >
                <input
                  id="profile-github"
                  type="url"
                  className="form-input"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.github)}
                />
              </FormField>

              <FormField
                id="profile-linkedin"
                label="LinkedIn URL"
                error={fieldErrors.linkedin}
              >
                <input
                  id="profile-linkedin"
                  type="url"
                  className="form-input"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.linkedin)}
                />
              </FormField>

              <FormField
                id="profile-portfolio"
                label="Portfolio URL"
                error={fieldErrors.portfolio}
              >
                <input
                  id="profile-portfolio"
                  type="url"
                  className="form-input"
                  value={portfolio}
                  onChange={(e) => setPortfolio(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.portfolio)}
                />
              </FormField>
            </fieldset>

            <Button type="submit" disabled={saving || redirecting}>
              {saving
                ? "Saving..."
                : redirecting
                  ? "Redirecting..."
                  : "Save profile"}
            </Button>
          </form>
        </Card>

        <Card as="section">
          <h2>Documents &amp; Photo</h2>

          <div className="form-stack">
            <FileUpload
              id="profile-picture-upload"
              label="Profile picture"
              accept={PROFILE_PICTURE_ACCEPT}
              hint="JPG, JPEG, or PNG up to 5 MB"
              allowedTypes={PROFILE_PICTURE_ALLOWED_TYPES}
              maxBytes={PROFILE_PICTURE_MAX_BYTES}
              typeError="Only JPG, JPEG and PNG images are allowed!"
              sizeError="Profile picture must be 5 MB or smaller."
              onUpload={handlePictureUpload}
              showImagePreview
            />

            <hr className="divider" />

            {resumeUrl ? (
              <p>
                Current resume:{" "}
                <a href={resumeUrl} target="_blank" rel="noopener noreferrer">
                  View uploaded resume (PDF)
                </a>
              </p>
            ) : (
              <p className="muted-text">No resume uploaded yet.</p>
            )}

            <FileUpload
              id="profile-resume-upload"
              label="Resume (PDF)"
              accept={RESUME_ACCEPT}
              hint="PDF up to 2 MB"
              allowedTypes={RESUME_ALLOWED_TYPES}
              maxBytes={RESUME_MAX_BYTES}
              typeError="Only PDF files are allowed!"
              sizeError="Resume must be 2 MB or smaller."
              onUpload={handleResumeUpload}
            />
          </div>
        </Card>
      </div>
    </main>
  );
}
