import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, useLocation } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import App from "../App.jsx";
import { TOKEN_STORAGE_KEY } from "./tokenStorage.js";
import { useAuth } from "./useAuth.js";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

function AuthHarness() {
  const { user, token, loading, authError, isAuthenticated, login, signup, logout } =
    useAuth();
  const location = useLocation();

  return (
    <div>
      <div data-testid="path">{`${location.pathname}${location.search}`}</div>
      <div data-testid="loading">{String(loading)}</div>
      <div data-testid="authenticated">{String(isAuthenticated)}</div>
      <div data-testid="token">{token || ""}</div>
      <div data-testid="user-role">{user?.role || ""}</div>
      <div data-testid="user-name">{user?.name || ""}</div>
      <div data-testid="auth-error">{authError || ""}</div>
      <button
        type="button"
        onClick={() =>
          login({ email: "student@example.com", password: "password123" }).catch(() => {})
        }
      >
        Do Login
      </button>
      <button
        type="button"
        onClick={() =>
          signup({
            name: "Recruiter Jane",
            email: "recruiter@example.com",
            password: "password123",
            role: "recruiter",
            recruiterCode: "INVITE-123",
          }).catch(() => {})
        }
      >
        Do Recruiter Signup
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

describe("FE-02: API Client, AuthContext & Route Protection", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("initializes unauthenticated when no token is stored", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: "Find the role that fits your skills" })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("logs in successfully, stores JWT, and updates user with role", async () => {
    server.use(
      http.post("*/api/auth/login", async ({ request }) => {
        const body = await request.json();
        expect(body).toEqual({
          email: "student@example.com",
          password: "password123",
        });
        return HttpResponse.json({
          success: true,
          message: "Login Successful",
          token: "jwt-student-token",
          user: {
            id: "u1",
            name: "Alice Student",
            email: "student@example.com",
            role: "student",
          },
        });
      }),
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({
          success: true,
          user: {
            _id: "u1",
            name: "Alice Student",
            email: "student@example.com",
            role: "student",
            bio: "CS senior",
            skills: ["React", "Node.js"],
          },
        })
      )
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");

    await act(async () => {
      screen.getByRole("button", { name: "Do Login" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    });

    expect(screen.getByTestId("user-role")).toHaveTextContent("student");
    expect(screen.getByTestId("user-name")).toHaveTextContent("Alice Student");
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("jwt-student-token");
  });

  it("clears token and keeps unauthenticated state if profile hydration fails during login", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json({
          success: true,
          token: "jwt-student-token",
          user: {
            id: "u1",
            name: "Alice Student",
            email: "student@example.com",
            role: "student",
          },
        })
      ),
      http.get("*/api/auth/profile", () =>
        HttpResponse.json(
          { success: false, message: "Profile service unavailable" },
          { status: 500 }
        )
      )
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    await act(async () => {
      screen.getByRole("button", { name: "Do Login" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("auth-error")).toHaveTextContent(
        "Profile service unavailable"
      );
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("token")).toHaveTextContent("");
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("handles login failure (401) without storing token or treating it as session expiry", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { success: false, message: "Invalid Credentials" },
          { status: 401 }
        )
      )
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    await act(async () => {
      screen.getByRole("button", { name: "Do Login" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("auth-error")).toHaveTextContent("Invalid Credentials");
    });

    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("supports recruiter signup with invitation code and handles signup failure", async () => {
    server.use(
      http.post("*/api/auth/signup", async ({ request }) => {
        const body = await request.json();
        expect(body.role).toBe("recruiter");
        expect(body.recruiterCode).toBe("INVITE-123");
        return HttpResponse.json(
          {
            success: true,
            message: "User created successfully!",
            token: "jwt-recruiter-token",
            user: {
              id: "r1",
              name: "Recruiter Jane",
              email: "recruiter@example.com",
              role: "recruiter",
            },
          },
          { status: 201 }
        );
      })
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    await act(async () => {
      screen.getByRole("button", { name: "Do Recruiter Signup" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("user-role")).toHaveTextContent("recruiter");
    });
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("jwt-recruiter-token");

    // Signup error case (409)
    server.use(
      http.post("*/api/auth/signup", () =>
        HttpResponse.json(
          { success: false, message: "Email already registered" },
          { status: 409 }
        )
      )
    );

    await act(async () => {
      screen.getByRole("button", { name: "Do Recruiter Signup" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("auth-error")).toHaveTextContent(
        "Email already registered"
      );
    });
  });

  it("restores session from localStorage token using Bearer header and shows loading state", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "persisted-jwt");

    let resolveProfile;
    server.use(
      http.get("*/api/auth/profile", ({ request }) => {
        expect(request.headers.get("authorization")).toBe("Bearer persisted-jwt");
        return new Promise((resolve) => {
          resolveProfile = () =>
            resolve(
              HttpResponse.json({
                success: true,
                user: {
                  _id: "u99",
                  name: "Restored Student",
                  email: "restored@example.com",
                  role: "student",
                },
              })
            );
        });
      }),
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json({ success: true, count: 0, jobs: [] })
      ),
      http.get("*/api/applications/my", () =>
        HttpResponse.json({ success: true, count: 0, applications: [] })
      )
    );

    render(
      <MemoryRouter initialEntries={["/student"]}>
        <App />
      </MemoryRouter>
    );

    // Loading state while session restoration is in flight
    expect(screen.getByRole("status")).toHaveTextContent("Loading session...");

    await waitFor(() => {
      expect(typeof resolveProfile).toBe("function");
    });

    await act(async () => {
      resolveProfile();
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Student Dashboard" })).toBeInTheDocument();
    });
  });

  it("clears expired token on 401 during session restore and redirects to /login?expired=1", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "expired-jwt");

    server.use(
      http.get("*/api/auth/profile", () =>
        HttpResponse.json(
          { success: false, message: "Invalid or Expired Token" },
          { status: 401 }
        )
      )
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/student"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("path")).toHaveTextContent("/login?expired=1");
    });

    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("clears token and user state on logout", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "valid-jwt");
    server.use(
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({
          success: true,
          user: { _id: "u1", name: "Alice", email: "alice@example.com", role: "student" },
        })
      )
    );

    const { AuthProvider } = await import("./AuthContext.jsx");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider>
          <AuthHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    });

    await act(async () => {
      screen.getByRole("button", { name: "Do Logout" }).click();
    });

    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("token")).toHaveTextContent("");
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("redirects unauthenticated users away from protected routes to /login", () => {
    render(
      <MemoryRouter initialEntries={["/student"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("blocks students from recruiter routes and recruiters from student routes", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "student-jwt");
    server.use(
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({
          success: true,
          user: { _id: "s1", name: "Student", email: "s@example.com", role: "student" },
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/recruiter"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Student Dashboard" })).toBeInTheDocument();
    });

    window.localStorage.setItem(TOKEN_STORAGE_KEY, "recruiter-jwt");
    server.use(
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({
          success: true,
          user: { _id: "r1", name: "Recruiter", email: "r@example.com", role: "recruiter" },
        })
      ),
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json({ success: true, count: 0, jobs: [] })
      ),
      http.get("*/api/applications/my", () =>
        HttpResponse.json({ success: true, count: 0, applications: [] })
      )
    );

    render(
      <MemoryRouter initialEntries={["/student"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Recruiter Dashboard" })).toBeInTheDocument();
    });
  });
});
