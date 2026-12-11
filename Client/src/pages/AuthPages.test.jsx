import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import App from "../App.jsx";
import { TOKEN_STORAGE_KEY } from "../auth/tokenStorage.js";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

describe("FE-03: Landing, Login, Signup & Role-Aware Navbar", () => {
  it("renders Landing page with student/recruiter value proposition and auth CTAs", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: "Find the role that fits your skills" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "For Students" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "For Recruiters" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/signup"
    );
    expect(
      screen.getByRole("link", { name: "Sign in to your account" })
    ).toHaveAttribute("href", "/login");
  });

  it("validates login form client-side before calling the API", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "bad-email" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "short" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByText("Please enter a valid email address.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters.")
    ).toBeInTheDocument();
  });

  it("logs in a student, redirects to /student, shows student Navbar, and supports logout", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json({
          success: true,
          token: "student-jwt",
          user: {
            id: "s1",
            name: "Alice",
            email: "alice@example.com",
            role: "student",
          },
        })
      ),
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({
          success: true,
          user: {
            _id: "s1",
            name: "Alice",
            email: "alice@example.com",
            role: "student",
          },
        })
      ),
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json(
          { success: false, message: "Please add skills to your profile" },
          { status: 400 }
        )
      ),
      http.get("*/api/applications/my", () =>
        HttpResponse.json({ success: true, count: 0, applications: [] })
      )
    );

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", { name: "Student Dashboard" })
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/student"
    );
    expect(screen.getByRole("link", { name: "Jobs" })).toHaveAttribute(
      "href",
      "/student/jobs"
    );
    expect(screen.getByRole("link", { name: "Recommended" })).toHaveAttribute(
      "href",
      "/student/recommended"
    );
    expect(screen.getByRole("link", { name: "Applications" })).toHaveAttribute(
      "href",
      "/student/applications"
    );
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/student/profile"
    );

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("displays server error on invalid login and expired banner when ?expired=1", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { success: false, message: "Invalid Credentials" },
          { status: 401 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/login?expired=1"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByText("Your session has expired. Please log in again.")
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrongpassword" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid Credentials");
  });

  it("validates signup fields and requires recruiter code when recruiter role is selected", async () => {
    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Account type"), {
      target: { value: "recruiter" },
    });
    expect(screen.getByLabelText("Recruiter invitation code")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Al" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "invalid" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("Name must contain at least 3 characters.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Recruiter invitation code is required.")
    ).toBeInTheDocument();
  });

  it("signs up a recruiter, redirects to /recruiter, and displays recruiter Navbar", async () => {
    server.use(
      http.post("*/api/auth/signup", async ({ request }) => {
        const body = await request.json();
        expect(body).toEqual({
          name: "Recruiter Bob",
          email: "bob@company.com",
          password: "password123",
          role: "recruiter",
          recruiterCode: "REC-2026",
        });
        return HttpResponse.json(
          {
            success: true,
            token: "recruiter-jwt",
            user: {
              id: "r1",
              name: "Recruiter Bob",
              email: "bob@company.com",
              role: "recruiter",
            },
          },
          { status: 201 }
        );
      }),
      http.get("*/api/jobs/mine", () =>
        HttpResponse.json({
          success: true,
          count: 0,
          pagination: { currentPage: 1, totalPages: 0, totalJobs: 0 },
          jobs: [],
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Recruiter Bob" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "bob@company.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByLabelText("Account type"), {
      target: { value: "recruiter" },
    });
    fireEvent.change(screen.getByLabelText("Recruiter invitation code"), {
      target: { value: "REC-2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", { name: "Recruiter Dashboard" })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Post your first job" })
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/recruiter"
    );
    expect(screen.getByRole("link", { name: "Post job" })).toHaveAttribute(
      "href",
      "/recruiter/jobs/new"
    );
    expect(screen.queryByRole("link", { name: "Recommended" })).not.toBeInTheDocument();
  });

  it("displays 409 server error when signup email is already registered and toggles mobile menu", async () => {
    server.use(
      http.post("*/api/auth/signup", () =>
        HttpResponse.json(
          { success: false, message: "Email already registered" },
          { status: 409 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <App />
      </MemoryRouter>
    );

    const menuButton = screen.getByRole("button", { name: "Toggle navigation menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Duplicate User" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "dup@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Email already registered");
    });
  });

  it("toggles password visibility, focuses first invalid field, and disables submit while loading", async () => {
    server.use(
      http.post("*/api/auth/login", async () => {
        await new Promise((r) => setTimeout(r, 80));
        return HttpResponse.json(
          { success: false, message: "Invalid Credentials" },
          { status: 401 }
        );
      })
    );

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText("Password");
    const toggleBtn = screen.getByRole("button", { name: "Show password" });
    expect(passwordInput).toHaveAttribute("type", "password");
    expect(toggleBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Invalid submit focuses Email field
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveFocus();

    // Valid submit shows loading state with disabled + aria-busy
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(passwordInput, {
      target: { value: "password123" },
    });
    const submitBtn = screen.getByRole("button", { name: "Log in" });
    fireEvent.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid Credentials");
  });

  it("preselects signup role from ?role= query param and falls back safely for invalid values", () => {
    render(
      <MemoryRouter initialEntries={["/signup?role=recruiter"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Account type")).toHaveValue("recruiter");
    expect(screen.getByLabelText("Recruiter invitation code")).toBeInTheDocument();

    cleanup();
    render(
      <MemoryRouter initialEntries={["/signup?role=admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Account type")).toHaveValue("student");
    expect(
      screen.queryByLabelText("Recruiter invitation code")
    ).not.toBeInTheDocument();
  });

  it("shows recruiter invitation code guidance and distinguishes invalid vs unconfigured errors", async () => {
    server.use(
      http.post("*/api/auth/signup", async ({ request }) => {
        const body = await request.json();
        if (body.recruiterCode === "WRONG") {
          return HttpResponse.json(
            { success: false, message: "Invalid recruiter invitation code" },
            { status: 403 }
          );
        }
        return HttpResponse.json(
          { success: false, message: "Recruiter registration is not configured" },
          { status: 403 }
        );
      })
    );

    render(
      <MemoryRouter initialEntries={["/signup?role=recruiter"]}>
        <App />
      </MemoryRouter>
    );

    const guidanceText =
      "Enter the invitation code provided by the SkillBridge administrator. Don't have a code? Contact the SkillBridge team to request recruiter access.";
    expect(screen.getByText(guidanceText)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Recruiter Jane" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jane@company.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByLabelText("Recruiter invitation code"), {
      target: { value: "WRONG" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The recruiter invitation code is incorrect. Please check the code provided by the SkillBridge administrator and try again."
    );

    fireEvent.change(screen.getByLabelText("Recruiter invitation code"), {
      target: { value: "ANY-CODE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Recruiter registration is not configured by the administrator. Please contact the SkillBridge team to request recruiter access."
      );
    });
  });

  it("hydrates complete student profile after logout and re-login without page reload", async () => {
    const completedProfile = {
      _id: "s1",
      name: "Alice",
      email: "alice@example.com",
      role: "student",
      bio: "Full-stack student",
      college: "State University",
      branch: "Computer Science",
      graduationYear: 2026,
      skills: ["React", "Node.js"],
      resume: { url: "https://res.cloudinary.com/demo/raw/upload/resume.pdf" },
      profilePicture: { url: "https://res.cloudinary.com/demo/image/upload/pic.png" },
    };

    window.localStorage.setItem(TOKEN_STORAGE_KEY, "initial-jwt");

    server.use(
      http.get("*/api/auth/profile", () =>
        HttpResponse.json({ success: true, user: completedProfile })
      ),
      http.post("*/api/auth/login", () =>
        HttpResponse.json({
          success: true,
          token: "relogin-jwt",
          user: {
            id: "s1",
            name: "Alice",
            email: "alice@example.com",
            role: "student",
          },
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

    expect(
      await screen.findByRole("heading", { name: "Profile Completeness: 100%" })
    ).toBeInTheDocument();
    expect(screen.getByText("Your profile is complete.")).toBeInTheDocument();

    // Logout and log back in without a full page reload
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", { name: "Profile Completeness: 100%" })
    ).toBeInTheDocument();
    expect(screen.getByText("Your profile is complete.")).toBeInTheDocument();
    expect(await screen.findByText("No matching jobs found yet.")).toBeInTheDocument();
  });

  it("stays on login page with error and clears token if profile hydration fails", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json({
          success: true,
          token: "student-jwt",
          user: {
            id: "s1",
            name: "Alice",
            email: "alice@example.com",
            role: "student",
          },
        })
      ),
      http.get("*/api/auth/profile", () =>
        HttpResponse.json(
          { success: false, message: "Could not load profile" },
          { status: 500 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load profile");
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });
});
