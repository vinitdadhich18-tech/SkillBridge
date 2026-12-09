import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import App from "../../App.jsx";
import { TOKEN_STORAGE_KEY } from "../../auth/tokenStorage.js";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

function mockRecruiterSession() {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, "recruiter-jwt");
  server.use(
    http.get("*/api/auth/profile", () =>
      HttpResponse.json({
        success: true,
        user: {
          _id: "r1",
          name: "Hiring Manager",
          email: "hr@example.com",
          role: "recruiter",
        },
      })
    )
  );
}

const sampleApplications = [
  {
    _id: "app1",
    applicant: {
      _id: "s1",
      name: "Alice Student",
      email: "alice@example.com",
      skills: ["React", "Node.js"],
      college: "MIT",
      branch: "CS",
      graduationYear: 2026,
      profilePicture: { url: "https://res.cloudinary.com/test/alice.png" },
    },
    resumeUrl: "https://res.cloudinary.com/test/alice_resume.pdf",
    coverLetter: "I built three React apps.",
    status: "Applied",
    createdAt: new Date().toISOString(),
  },
  {
    _id: "app2",
    applicant: {
      _id: "s2",
      name: "Bob Candidate",
      email: "bob@example.com",
      skills: ["Python"],
      college: "Stanford",
    },
    resumeUrl: "https://res.cloudinary.com/test/bob_resume.pdf",
    coverLetter: "",
    status: "Shortlisted",
    createdAt: new Date().toISOString(),
  },
];

describe("FE-09: Recruiter Applicants & Status Management", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders applicants, expands cover letter, filters by status, and updates status", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/applications/job/j1", () =>
        HttpResponse.json({
          success: true,
          count: sampleApplications.length,
          applications: sampleApplications,
        })
      ),
      http.put("*/api/applications/app1/status", async ({ request }) => {
        const body = await request.json();
        expect(body.status).toBe("Under Review");
        return HttpResponse.json({
          success: true,
          message: "Application status updated successfully",
          application: {
            ...sampleApplications[0],
            status: "Under Review",
          },
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Alice Student" })
    ).toBeInTheDocument();
    expect(screen.getByText(/MIT/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "View resume (PDF)" })[0]
    ).toHaveAttribute("rel", "noopener noreferrer");

    // Expand cover letter
    expect(screen.queryByText("I built three React apps.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show cover letter" }));
    expect(screen.getByText("I built three React apps.")).toBeInTheDocument();

    // Update status
    const aliceSelect = screen.getByLabelText("Status for Alice Student");
    fireEvent.change(aliceSelect, { target: { value: "Under Review" } });

    await waitFor(() => {
      expect(aliceSelect).toHaveValue("Under Review");
    });

    // Filter by status
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "Shortlisted" },
    });
    expect(screen.queryByText("Alice Student")).not.toBeInTheDocument();
    expect(screen.getByText("Bob Candidate")).toBeInTheDocument();
  });

  it("reverts status and displays error alert when status update fails", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/applications/job/j1", () =>
        HttpResponse.json({
          success: true,
          count: 1,
          applications: [sampleApplications[0]],
        })
      ),
      http.put("*/api/applications/app1/status", () =>
        HttpResponse.json(
          { success: false, message: "Illegal status transition" },
          { status: 409 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    const aliceSelect = await screen.findByLabelText("Status for Alice Student");
    expect(aliceSelect).toHaveValue("Applied");

    fireEvent.change(aliceSelect, { target: { value: "Accepted" } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Illegal status transition"
    );
    expect(aliceSelect).toHaveValue("Applied");
  });

  it("renders empty state and handles 403 unauthorized error", async () => {
    mockRecruiterSession();
    let mode = "empty";
    server.use(
      http.get("*/api/applications/job/j1", () => {
        if (mode === "empty") {
          return HttpResponse.json({
            success: true,
            count: 0,
            applications: [],
          });
        }
        return HttpResponse.json(
          {
            success: false,
            message: "You are not authorized to view these applications",
          },
          { status: 403 }
        );
      })
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "No applicants yet" })
    ).toBeInTheDocument();

    cleanup();
    mode = "forbidden";
    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You are not authorized to view these applications"
    );
  });
});
