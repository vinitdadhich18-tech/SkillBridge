import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  PROFILE_LIMITS,
} from "./constants.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

export function validateLogin({ email, password }) {
  const errors = {};
  const trimmedEmail = String(email || "").trim();

  if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password || String(password).length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  return errors;
}

export function validateSignup({ name, email, password, role, recruiterCode }) {
  const errors = {};
  const trimmedName = String(name || "").trim();
  const trimmedEmail = String(email || "").trim();

  if (trimmedName.length < 3) {
    errors.name = "Name must contain at least 3 characters.";
  } else if (trimmedName.length > 100) {
    errors.name = "Name cannot exceed 100 characters.";
  }

  if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password || String(password).length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (role !== "student" && role !== "recruiter") {
    errors.role = "Please select a valid role.";
  }

  if (role === "recruiter" && !String(recruiterCode || "").trim()) {
    errors.recruiterCode = "Recruiter invitation code is required.";
  }

  return errors;
}

export function validateProfile({
  bio = "",
  college = "",
  branch = "",
  graduationYear = "",
  github = "",
  linkedin = "",
  portfolio = "",
  skills = [],
}) {
  const errors = {};

  if (String(bio).trim().length > PROFILE_LIMITS.bioMax) {
    errors.bio = `Bio cannot exceed ${PROFILE_LIMITS.bioMax} characters.`;
  }

  if (String(college).trim().length > PROFILE_LIMITS.collegeMax) {
    errors.college = `College name cannot exceed ${PROFILE_LIMITS.collegeMax} characters.`;
  }

  if (String(branch).trim().length > PROFILE_LIMITS.branchMax) {
    errors.branch = `Branch cannot exceed ${PROFILE_LIMITS.branchMax} characters.`;
  }

  const gradStr = String(graduationYear ?? "").trim();
  if (gradStr !== "") {
    const parsed = Number(gradStr);
    if (
      !Number.isInteger(parsed) ||
      parsed < PROFILE_LIMITS.gradYearMin ||
      parsed > PROFILE_LIMITS.gradYearMax
    ) {
      errors.graduationYear = `Graduation year must be an integer between ${PROFILE_LIMITS.gradYearMin} and ${PROFILE_LIMITS.gradYearMax}.`;
    }
  }

  for (const [key, label] of [
    ["github", "GitHub"],
    ["linkedin", "LinkedIn"],
    ["portfolio", "Portfolio"],
  ]) {
    const val = String({ github, linkedin, portfolio }[key] || "").trim();
    if (val !== "") {
      if (val.length > PROFILE_LIMITS.urlMax) {
        errors[key] = `${label} URL cannot exceed ${PROFILE_LIMITS.urlMax} characters.`;
      } else if (!isHttpUrl(val)) {
        errors[key] = `Please enter a valid ${label} URL (http:// or https://).`;
      }
    }
  }

  if (!Array.isArray(skills) || skills.length > PROFILE_LIMITS.maxSkills) {
    errors.skills = `Cannot exceed ${PROFILE_LIMITS.maxSkills} skills.`;
  }

  return errors;
}

export function validateFile(file, { allowedTypes, maxBytes, typeError, sizeError }) {
  if (!file) {
    return "Please select a file to upload.";
  }
  if (!allowedTypes.includes(file.type)) {
    return typeError;
  }
  if (file.size > maxBytes) {
    return sizeError;
  }
  return null;
}

export function validateJobForm({
  title = "",
  company = "",
  location = "",
  jobType = "",
  salary = "",
  description = "",
  experienceLevel = "",
  deadline = "",
}) {
  const errors = {};

  if (String(title).trim().length < 3) {
    errors.title = "Job title must be at least 3 characters.";
  }
  if (String(company).trim().length < 2) {
    errors.company = "Company name must be at least 2 characters.";
  }
  if (String(location).trim().length < 2) {
    errors.location = "Location must be at least 2 characters.";
  }
  if (!JOB_TYPES.includes(jobType)) {
    errors.jobType = "Please select a valid job type.";
  }
  if (!String(salary).trim()) {
    errors.salary = "Salary is required.";
  }
  if (String(description).trim().length < 20) {
    errors.description = "Description must be at least 20 characters.";
  }
  if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
    errors.experienceLevel = "Please select a valid experience level.";
  }

  if (!deadline) {
    errors.deadline = "Application deadline is required.";
  } else {
    const parsed = new Date(deadline);
    if (Number.isNaN(parsed.getTime())) {
      errors.deadline = "Please enter a valid deadline date.";
    } else if (parsed.getTime() <= Date.now()) {
      errors.deadline = "Application deadline must be in the future.";
    }
  }

  return errors;
}
