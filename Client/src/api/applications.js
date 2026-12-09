import { request } from "./client.js";

export function applyForJob(jobId, { coverLetter = "" } = {}) {
  return request("POST", `/applications/job/${encodeURIComponent(jobId)}`, {
    body: { coverLetter },
  });
}

export function getMyApplications() {
  return request("GET", "/applications/my");
}

export function getJobApplications(jobId) {
  return request("GET", `/applications/job/${encodeURIComponent(jobId)}`);
}

export function updateApplicationStatus(applicationId, status) {
  return request("PUT", `/applications/${encodeURIComponent(applicationId)}/status`, {
    body: { status },
  });
}
