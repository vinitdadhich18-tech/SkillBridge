import { clearStoredToken, getStoredToken } from "../auth/tokenStorage.js";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

function buildUrl(path, query) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = `${API_BASE_URL}${normalizedPath}`;

  if (!query) {
    return base;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${base}?${queryString}` : base;
}

export async function request(method, path, { body, formData, query, headers = {} } = {}) {
  const url = buildUrl(path, query);
  const requestHeaders = { ...headers };

  const token = getStoredToken();
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let requestBody;
  if (formData instanceof FormData) {
    requestBody = formData;
  } else if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
    });
  } catch {
    throw {
      status: 0,
      message: "Network error. Please check your connection and try again.",
    };
  }

  let data;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const isAuthAttempt = path === "/auth/login" || path === "/auth/signup";
    if (response.status === 401 && !isAuthAttempt) {
      clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    throw {
      status: response.status,
      message: data?.message || response.statusText || "Request failed",
    };
  }

  return data;
}
