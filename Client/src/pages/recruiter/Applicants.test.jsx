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

  it("navigates across applicant pages using Pagination", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/applications/job/j1", ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get("page") || "1");
        if (page === 2) {
          return HttpResponse.json({
            success: true,
            count: 1,
            pagination: {
              currentPage: 2,
              limit: 10,
              totalApplications: 2,
              totalPages: 2,
              hasNextPage: false,
              hasPreviousPage: true,
            },
            applications: [
              {
                _id: "app-p2",
                status: "Shortlisted",
                resumeUrl: "https://res.cloudinary.com/test/p2.pdf",
                createdAt: new Date().toISOString(),
                applicant: { name: "Page Two Applicant", email: "p2@test.com", skills: [] },
              },
            ],
          });
        }
        return HttpResponse.json({
          success: true,
          count: 1,
          pagination: {
            currentPage: 1,
            limit: 10,
            totalApplications: 2,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
          applications: [
            {
              _id: "app-p1",
              status: "Applied",
              resumeUrl: "https://res.cloudinary.com/test/p1.pdf",
              createdAt: new Date().toISOString(),
              applicant: { name: "Page One Applicant", email: "p1@test.com", skills: [] },
            },
          ],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Page One Applicant")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2 (2 applicants)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Page Two Applicant")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2 (2 applicants)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("filters applicants by search query and opens/closes Candidate Details drawer", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/applications/job/j1", () =>
        HttpResponse.json({
          success: true,
          count: sampleApplications.length,
          applications: sampleApplications,
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Alice Student" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search applicants"), {
      target: { value: "Python" },
    });

    expect(
      screen.queryByRole("heading", { name: "Alice Student" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Bob Candidate" })
    ).toBeInTheDocument();

    const detailsBtn = screen.getByRole("button", { name: "Details" });
    detailsBtn.focus();
    fireEvent.click(detailsBtn);
    const drawer = screen.getByRole("dialog", { name: "Candidate details" });
    expect(drawer).toBeInTheDocument();

    const closeBtn = screen.getByRole("button", { name: "Close" });
    const resumeLink = screen.getByRole("link", { name: "Open resume snapshot" });
    expect(closeBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(resumeLink).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab" });
    expect(closeBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Candidate details" })
    ).not.toBeInTheDocument();
    expect(detailsBtn).toHaveFocus();
  });
});
