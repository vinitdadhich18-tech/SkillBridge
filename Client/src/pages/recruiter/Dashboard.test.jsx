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

describe("FE-08: Recruiter Dashboard & Job Management", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("fetches recruiter jobs from /api/jobs/mine and deletes via ConfirmDialog", async () => {
    mockRecruiterSession();
    let hitMineEndpoint = false;
    let jobs = [
      {
        _id: "j1",
        title: "My Open Role",
        company: "Acme",
        location: "Remote",
        jobType: "Full-Time",
        deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
        createdBy: { _id: "r1", name: "Hiring Manager" },
      },
    ];

    server.use(
      http.get("*/api/jobs/mine", () => {
        hitMineEndpoint = true;
        return HttpResponse.json({
          success: true,
          count: jobs.length,
          pagination: { currentPage: 1, totalPages: 1, totalJobs: jobs.length },
          jobs,
        });
      }),
      http.delete("*/api/jobs/j1", () => {
        jobs = jobs.filter((j) => j._id !== "j1");
        return HttpResponse.json({
          success: true,
          message: "Job deleted successfully",
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/recruiter"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "My Open Role" })
    ).toBeInTheDocument();
    expect(hitMineEndpoint).toBe(true);
    expect(screen.getByText("Open")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/Existing student applications will remain in history/)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete job" }));

    expect(
      await screen.findByRole("heading", { name: "Post your first job" })
    ).toBeInTheDocument();
  });

  it("validates JobForm and creates a new job with ISO Z deadline", async () => {
    mockRecruiterSession();
    let createdPayload = null;

    server.use(
      http.post("*/api/jobs", async ({ request }) => {
        createdPayload = await request.json();
        return HttpResponse.json(
          {
            success: true,
            message: "Job created successfully",
            job: { _id: "j-new", ...createdPayload },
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
      <MemoryRouter initialEntries={["/recruiter/jobs/new"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Post a New Job" })
    ).toBeInTheDocument();

    // Trigger client-side validation
    fireEvent.click(screen.getByRole("button", { name: "Publish job" }));
    expect(
      await screen.findByText("Job title must be at least 3 characters.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Description must be at least 20 characters.")
    ).toBeInTheDocument();

    // Fill valid fields
    fireEvent.change(screen.getByLabelText("Job title"), {
      target: { value: "Senior React Developer" },
    });
    fireEvent.change(screen.getByLabelText("Company"), {
      target: { value: "SkillBridge" },
    });
    fireEvent.change(screen.getByLabelText("Location"), {
      target: { value: "Remote" },
    });
    fireEvent.change(screen.getByLabelText("Salary"), {
      target: { value: "$120,000" },
    });
    fireEvent.change(screen.getByLabelText("Application deadline"), {
      target: { value: "2030-06-15T12:00" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: {
        value: "Build accessible web applications with React and Node.js.",
      },
    });
    fireEvent.change(screen.getByLabelText("Required skills"), {
      target: { value: "React" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Add" })[0]);

    fireEvent.click(screen.getByRole("button", { name: "Publish job" }));

    expect(
      await screen.findByRole("heading", { name: "Recruiter Dashboard" })
    ).toBeInTheDocument();
    expect(createdPayload.title).toBe("Senior React Developer");
    expect(createdPayload.skillsRequired).toEqual(["React"]);
    expect(createdPayload.deadline.endsWith("Z")).toBe(true);
  });

  it("loads existing job in edit mode and blocks non-owner edit", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/jobs/j-other", () =>
        HttpResponse.json({
          success: true,
          job: {
            _id: "j-other",
            title: "Not Mine",
            company: "Other Co",
            location: "LA",
            jobType: "Full-Time",
            experienceLevel: "Fresher",
            salary: "$80k",
            description: "Someone else's job posting description.",
            deadline: new Date(Date.now() + 86400000).toISOString(),
            createdBy: { _id: "r2", name: "Other Recruiter" },
          },
        })
      ),
      http.get("*/api/jobs/j-own", () =>
        HttpResponse.json({
          success: true,
          job: {
            _id: "j-own",
            title: "My Editable Job",
            company: "Acme",
            location: "Remote",
            jobType: "Full-Time",
            experienceLevel: "Fresher",
            salary: "$85,000",
            description: "Maintain backend services and APIs.",
            skillsRequired: ["Node.js"],
            requirements: ["CS degree"],
            deadline: "2030-07-01T10:00:00.000Z",
            createdBy: { _id: "r1", name: "Hiring Manager" },
          },
        })
      ),
      http.put("*/api/jobs/j-own", async ({ request }) => {
        const body = await request.json();
        return HttpResponse.json({
          success: true,
          message: "Job updated successfully",
          job: { _id: "j-own", ...body },
        });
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

    // Non-owner edit blocked
    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j-other/edit"]}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You are not authorized to edit this job."
    );

    // Owner edit succeeds
    cleanup();
    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j-own/edit"]}>
        <App />
      </MemoryRouter>
    );

    const titleInput = await screen.findByLabelText("Job title");
    expect(titleInput).toHaveValue("My Editable Job");

    fireEvent.change(titleInput, { target: { value: "Updated Job Title" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Recruiter Dashboard" })
      ).toBeInTheDocument();
    });
  });

  it("paginates recruiter jobs via /api/jobs/mine", async () => {
    mockRecruiterSession();
    server.use(
      http.get("*/api/jobs/mine", ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get("page") || "1");
        if (page === 2) {
          return HttpResponse.json({
            success: true,
            count: 1,
            pagination: {
              currentPage: 2,
              limit: 10,
              totalJobs: 2,
              totalPages: 2,
              hasNextPage: false,
              hasPreviousPage: true,
            },
            jobs: [
              {
                _id: "j-p2",
                title: "Second Page Role",
                company: "Acme",
                location: "Remote",
                jobType: "Full-Time",
                deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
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
            totalJobs: 2,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
          jobs: [
            {
              _id: "j-p1",
              title: "First Page Role",
              company: "Acme",
              location: "Remote",
              jobType: "Full-Time",
              deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
            },
          ],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/recruiter"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "First Page Role" })
    ).toBeInTheDocument();
    expect(screen.getByText("Total jobs posted")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2 (2 jobs)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByRole("heading", { name: "Second Page Role" })
    ).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2 (2 jobs)")).toBeInTheDocument();
  });
});
