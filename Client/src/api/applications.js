import { request } from "./client.js";

export function applyForJob(jobId, { coverLetter = "" } = {}) {
  return request("POST", `/applications/job/${encodeURIComponent(jobId)}`, {
    body: { coverLetter },
  });
}

export function getMyApplications(query = {}) {
  return request("GET", "/applications/my", { query });
}

export function getJobApplications(jobId, query = {}) {
  return request("GET", `/applications/job/${encodeURIComponent(jobId)}`, {
    query,
  });
}

export function updateApplicationStatus(applicationId, status) {
  return request("PUT", `/applications/${encodeURIComponent(applicationId)}/status`, {
    body: { status },
  });
}
