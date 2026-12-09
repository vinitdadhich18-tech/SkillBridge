import { request } from "./client.js";

export function getJobs(query = {}) {
  return request("GET", "/jobs", { query });
}

export function getMyJobs(query = {}) {
  return request("GET", "/jobs/mine", { query });
}

export function getJobById(id) {
  return request("GET", `/jobs/${encodeURIComponent(id)}`);
}

export function getRecommendedJobs() {
  return request("GET", "/jobs/recommended");
}

export function createJob(jobData) {
  return request("POST", "/jobs", { body: jobData });
}

export function updateJob(id, jobData) {
  return request("PUT", `/jobs/${encodeURIComponent(id)}`, { body: jobData });
}

export function deleteJob(id) {
  return request("DELETE", `/jobs/${encodeURIComponent(id)}`);
}
