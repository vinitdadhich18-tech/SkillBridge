import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

const activeJob = {
  _id: "507f1f77bcf86cd799439011",
  title: "Backend Engineer",
  company: "CloudScale",
  location: "Remote",
  jobType: "Full-Time",
  experienceLevel: "0-1 Years",
  salary: "$95,000",
  description: "Build reliable Node.js APIs.",
  requirements: [],
  skillsRequired: ["Node.js"],
  deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  createdBy: { _id: "r1", name: "Recruiter" },
};

function mockStudent(overrides = {}) {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, "student-jwt");
  server.use(
    http.get("*/api/auth/profile", () =>
      HttpResponse.json({
        success: true,
        user: {
          _id: "s1",
          name: "Alice Student",
          email: "alice@example.com",
          role: "student",
          resume: { url: "https://res.cloudinary.com/test/resume.pdf" },
          ...overrides,
        },
      })
    )
  );
}

describe("FE-07: Apply Form & Application History", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("prompts student without resume to upload one instead of submitting", async () => {
    mockStudent({ resume: { url: "" } });
    server.use(
      http.get(`*/api/jobs/${activeJob._id}`, () =>
        HttpResponse.json({ success: true, job: activeJob })
      )
    );

    render(
      <MemoryRouter initialEntries={[`/jobs/${activeJob._id}`]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(
        "Please upload your PDF resume in your profile before applying."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Upload resume in Profile" })
    ).toHaveAttribute("href", "/student/profile");
    expect(
      screen.queryByRole("button", { name: "Submit application" })
    ).not.toBeInTheDocument();
  });

  it("validates cover letter counter/limit, submits application, and navigates to history", async () => {
    mockStudent();
    server.use(
      http.get(`*/api/jobs/${activeJob._id}`, () =>
        HttpResponse.json({ success: true, job: activeJob })
      ),
      http.post(`*/api/applications/job/${activeJob._id}`, async ({ request }) => {
        const body = await request.json();
        expect(body.coverLetter).toBe("Excited to join CloudScale!");
        return HttpResponse.json(
          {
            success: true,
            message: "Application submitted successfully",
            application: { _id: "a1", status: "Applied" },
          },
          { status: 201 }
        );
      }),
      http.get("*/api/applications/my", () =>
        HttpResponse.json({
          success: true,
          count: 1,
          applications: [
            {
              _id: "a1",
              job: activeJob,
              coverLetter: "Excited to join CloudScale!",
              status: "Applied",
              resumeUrl: "https://res.cloudinary.com/test/resume.pdf",
              createdAt: new Date().toISOString(),
            },
          ],
        })
      )
    );

    render(
      <MemoryRouter initialEntries={[`/jobs/${activeJob._id}`]}>
        <App />
      </MemoryRouter>
    );

    const textarea = await screen.findByLabelText("Cover letter (optional)");
    expect(screen.getByText("0 / 2000 characters")).toBeInTheDocument();

    // Exceed 2000 chars
    fireEvent.change(textarea, { target: { value: "a".repeat(2001) } });
    fireEvent.click(screen.getByRole("button", { name: "Submit application" }));
    expect(
      await screen.findByText("Cover letter cannot exceed 2000 characters.")
    ).toBeInTheDocument();

    // Valid cover letter
    fireEvent.change(textarea, {
      target: { value: "  Excited to join CloudScale!  " },
    });
    expect(screen.getByText("31 / 2000 characters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Submit application" }));

    expect(
      await screen.findByRole("heading", { name: "My Applications" })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Backend Engineer" })
    ).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("Applied")).toBeInTheDocument();
  });

  it("displays 409 already applied error on duplicate submission", async () => {
    mockStudent();
    server.use(
      http.get(`*/api/jobs/${activeJob._id}`, () =>
        HttpResponse.json({ success: true, job: activeJob })
      ),
      http.post(`*/api/applications/job/${activeJob._id}`, () =>
        HttpResponse.json(
          { success: false, message: "You have already applied for this job" },
          { status: 409 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={[`/jobs/${activeJob._id}`]}>
        <App />
      </MemoryRouter>
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Submit application" })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You have already applied for this job"
    );
  });

  it("renders application history including job:null orphan handling, empty state, and error retry", async () => {
    mockStudent();
    let mode = "error";
    server.use(
      http.get("*/api/applications/my", () => {
        if (mode === "error") {
          return HttpResponse.json(
            { success: false, message: "Internal Server Error" },
            { status: 500 }
          );
        }
        if (mode === "empty") {
          return HttpResponse.json({ success: true, count: 0, applications: [] });
        }
        return HttpResponse.json({
          success: true,
          count: 1,
          applications: [
            {
              _id: "a-orphan",
              job: null,
              coverLetter: "Orphan cover letter",
              status: "Shortlisted",
              resumeUrl: "https://res.cloudinary.com/test/resume.pdf",
              createdAt: new Date().toISOString(),
            },
          ],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/student/applications"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Internal Server Error"
    );

    mode = "empty";
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "No applications yet" })
    ).toBeInTheDocument();

    // Verify orphan rendering on fresh mount
    cleanup();
    mode = "orphan";
    render(
      <MemoryRouter initialEntries={["/student/applications"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Job no longer available" })
    ).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("Shortlisted")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View submitted resume" })
    ).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("navigates across student application history pages", async () => {
    mockStudent();
    server.use(
      http.get("*/api/applications/my", ({ request }) => {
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
                _id: "app-2",
                job: { _id: "j2", title: "Page Two Job", company: "Beta", location: "NYC" },
                status: "Shortlisted",
                createdAt: new Date().toISOString(),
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
              _id: "app-1",
              job: { _id: "j1", title: "Page One Job", company: "Acme", location: "Remote" },
              status: "Applied",
              createdAt: new Date().toISOString(),
            },
          ],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/student/applications"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Page One Job" })
    ).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2 (2 applications)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByRole("heading", { name: "Page Two Job" })
    ).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2 (2 applications)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });
});
