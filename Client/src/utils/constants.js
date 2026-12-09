export const RESUME_MAX_BYTES = 2 * 1024 * 1024; // 2 MB (Server/middleware/uploadMiddleware.js)
export const RESUME_ALLOWED_TYPES = ["application/pdf"];
export const RESUME_ACCEPT = ".pdf,application/pdf";

export const PROFILE_PICTURE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (Server/middleware/uploadMiddleware.js)
export const PROFILE_PICTURE_ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
];
export const PROFILE_PICTURE_ACCEPT = ".jpg,.jpeg,.png,image/jpeg,image/png";

export const PROFILE_LIMITS = {
  bioMax: 500,
  collegeMax: 150,
  branchMax: 100,
  gradYearMin: 1950,
  gradYearMax: 2100,
  urlMax: 300,
  maxSkills: 50,
  skillMax: 50,
};

export const JOB_TYPES = [
  "Full-Time",
  "Part-Time",
  "Internship",
  "Contract",
  "Remote",
];

export const EXPERIENCE_LEVELS = [
  "Fresher",
  "0-1 Years",
  "1-3 Years",
  "3+ Years",
];

export const COVER_LETTER_MAX = 2000;

export const APPLICATION_STATUSES = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Rejected",
  "Accepted",
];
