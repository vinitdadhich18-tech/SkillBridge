import { request } from "./client.js";

export function getJobs(query = {}) {
  return request("GET", "/jobs", { query });
}

export function getJobById(id) {
  return request("GET", `/jobs/${encodeURIComponent(id)}`);
}

export function getRecommendedJobs() {
  return request("GET", "/jobs/recommended");
}
