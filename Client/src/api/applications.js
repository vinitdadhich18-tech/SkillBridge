import { request } from "./client.js";

export function applyForJob(jobId, { coverLetter = "" } = {}) {
  return request("POST", `/applications/job/${encodeURIComponent(jobId)}`, {
    body: { coverLetter },
  });
}

export function getMyApplications() {
  return request("GET", "/applications/my");
}
