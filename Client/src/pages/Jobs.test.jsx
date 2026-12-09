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
  vi,
} from "vitest";
import App from "../App.jsx";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

const sampleJob = {
  _id: "507f1f77bcf86cd799439011",
  title: "Frontend Engineer",
  company: "SkillBridge Labs",
  location: "Remote",
  jobType: "Full-Time",
  experienceLevel: "1-3 Years",
  salary: "$100,000",
  description: "Build accessible React interfaces for students and recruiters.",
  requirements: ["2+ years React", "REST API experience"],
  skillsRequired: ["React", "JavaScript"],
  deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  createdBy: { _id: "r1", name: "Hiring Manager" },
};

describe("FE-05: Job Listing, Search, Filters, Pagination & Detail", () => {
  it("renders loading state then job cards and pagination controls", async () => {
    server.use(
      http.get("*/api/jobs", () =>
        HttpResponse.json({
          success: true,
          count: 1,
          pagination: {
            currentPage: 1,
            limit: 10,
            totalJobs: 15,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
          jobs: [sampleJob],
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/jobs"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText("Loading jobs...")).toBeInTheDocument();

    expect(
      await screen.findByRole("link", { name: "Frontend Engineer" })
    ).toHaveAttribute("href", `/jobs/${sampleJob._id}`);
    expect(screen.getByText(/SkillBridge Labs/)).toBeInTheDocument();
    expect(screen.getByText("Posted by Hiring Manager")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2 (15 jobs)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("syncs URL query parameters with filter inputs and pagination", async () => {
    const requestedUrls = [];
    server.use(
      http.get("*/api/jobs", ({ request }) => {
        requestedUrls.push(new URL(request.url).searchParams.toString());
        return HttpResponse.json({
          success: true,
          count: 1,
          pagination: {
            currentPage: 2,
            limit: 10,
            totalJobs: 20,
            totalPages: 2,
            hasNextPage: false,
            hasPreviousPage: true,
          },
          jobs: [sampleJob],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/jobs?search=React&jobType=Full-Time&page=2"]}>
        <App />
      </MemoryRouter>
    );

    await screen.findByRole("link", { name: "Frontend Engineer" });

    expect(screen.getByLabelText("Search")).toHaveValue("React");
    expect(screen.getByLabelText("Job Type")).toHaveValue("Full-Time");
    expect(requestedUrls[0]).toContain("search=React");
    expect(requestedUrls[0]).toContain("jobType=Full-Time");
    expect(requestedUrls[0]).toContain("page=2");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });

  it("debounces search input and sends raw special characters", async () => {
    const searches = [];

    server.use(
      http.get("*/api/jobs", ({ request }) => {
        const url = new URL(request.url);
        searches.push(url.searchParams.get("search") || "");
        return HttpResponse.json({
          success: true,
          count: 0,
          pagination: {
            currentPage: 1,
            limit: 10,
            totalJobs: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
          jobs: [],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/jobs"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(searches).toEqual([""]);
    });

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "C++" },
    });
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "C++ (Core)" },
    });

    // Debounce prevents immediate fetch on every keystroke
    expect(searches).toEqual([""]);

    await waitFor(
      () => {
        expect(searches).toEqual(["", "C++ (Core)"]);
      },
      { timeout: 1500 }
    );
  });

  it("renders empty state and error state with retry", async () => {
    let shouldFail = true;
    server.use(
      http.get("*/api/jobs", () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: "Database temporarily unavailable" },
            { status: 500 }
          );
        }
        return HttpResponse.json({
          success: true,
          count: 0,
          pagination: {
            currentPage: 1,
            limit: 10,
            totalJobs: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
          jobs: [],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/jobs"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Database temporarily unavailable"
    );

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByText("No jobs match your filters.")
    ).toBeInTheDocument();
  });

  it("renders JobDetail for valid job, expired label, and anonymous login CTA", async () => {
    const expiredJob = {
      ...sampleJob,
      deadline: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    };

    server.use(
      http.get(`*/api/jobs/${sampleJob._id}`, () =>
        HttpResponse.json({ success: true, job: expiredJob })
      )
    );

    render(
      <MemoryRouter initialEntries={[`/jobs/${sampleJob._id}`]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Frontend Engineer" })
    ).toBeInTheDocument();
    expect(screen.getByText("(Expired)")).toBeInTheDocument();
    expect(screen.getByText("2+ years React")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in to apply" })).toHaveAttribute(
      "href",
      "/login"
    );
  });

  it("handles 404 Job not found gracefully on JobDetail", async () => {
    server.use(
      http.get("*/api/jobs/507f1f77bcf86cd799439099", () =>
        HttpResponse.json(
          { success: false, message: "Job not found" },
          { status: 404 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/jobs/507f1f77bcf86cd799439099"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Job not found");
    });
    expect(screen.getByRole("link", { name: "Back to all jobs" })).toHaveAttribute(
      "href",
      "/jobs"
    );
  });
});
