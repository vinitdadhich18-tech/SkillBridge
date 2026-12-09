import { request } from "./client.js";

export function signup({ name, email, password, role, recruiterCode }) {
  const body = { name, email, password };
  if (role) {
    body.role = role;
  }
  if (recruiterCode) {
    body.recruiterCode = recruiterCode;
  }
  return request("POST", "/auth/signup", { body });
}

export function login({ email, password }) {
  return request("POST", "/auth/login", {
    body: { email, password },
  });
}

export function getProfile() {
  return request("GET", "/auth/profile");
}

export function updateProfile(profileData) {
  return request("PUT", "/auth/profile", { body: profileData });
}

export function uploadResume(file) {
  const formData = new FormData();
  formData.append("resume", file);
  return request("PUT", "/auth/upload-resume", { formData });
}

export function uploadProfilePicture(file) {
  const formData = new FormData();
  formData.append("profilePicture", file);
  return request("PUT", "/auth/upload-profile-picture", { formData });
}
