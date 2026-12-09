import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

function mockStudentSession() {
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
        },
      })
    )
  );
}

describe("FE-06: Skill-Based Job Recommendations", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders recommended jobs with matchPercentage badges and userSkills", async () => {
    mockStudentSession();
    server.use(
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json({
          success: true,
          count: 2,
          userSkills: ["JavaScript", "React"],
          jobs: [
            {
              _id: "j1",
              title: "React Developer",
              company: "Alpha Corp",
              location: "Remote",
              jobType: "Full-Time",
              experienceLevel: "Fresher",
              salary: "$90,000",
              skillsRequired: ["React", "JavaScript"],
              deadline: new Date(Date.now() + 86400000).toISOString(),
              createdBy: { _id: "r1", name: "Recruiter One" },
              matchPercentage: 100,
            },
            {
              _id: "j2",
              title: "Full-Stack Engineer",
              company: "Beta Corp",
              location: "NYC",
              jobType: "Full-Time",
              experienceLevel: "1-3 Years",
              salary: "$110,000",
              skillsRequired: ["JavaScript", "Go"],
              deadline: new Date(Date.now() + 86400000).toISOString(),
              createdBy: { _id: "r2", name: "Recruiter Two" },
              matchPercentage: 50,
            },
          ],
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/student/recommended"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("link", { name: "React Developer" })
    ).toBeInTheDocument();
    expect(screen.getByText("100% match")).toBeInTheDocument();
    expect(screen.getByText("50% match")).toBeInTheDocument();
    expect(screen.getByLabelText("Your skills")).toHaveTextContent("JavaScript");
    expect(screen.getByLabelText("Your skills")).toHaveTextContent("React");
  });

  it("shows a Profile CTA instead of a generic error when backend returns 400 no skills", async () => {
    mockStudentSession();
    server.use(
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json(
          {
            success: false,
            message: "Please add your skills to get job recommendations",
          },
          { status: 400 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/student/recommended"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", {
        name: "Add your skills to get recommendations",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Add skills in Profile" })
    ).toHaveAttribute("href", "/student/profile");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renders empty state when no jobs match and error state with retry on 500", async () => {
    mockStudentSession();
    let shouldFail = true;
    server.use(
      http.get("*/api/jobs/recommended", () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: "Internal Server Error" },
            { status: 500 }
          );
        }
        return HttpResponse.json({
          success: true,
          count: 0,
          userSkills: ["Rust"],
          jobs: [],
        });
      })
    );

    render(
      <MemoryRouter initialEntries={["/student/recommended"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Internal Server Error"
    );

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "No matching jobs found" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse all jobs" })
    ).toHaveAttribute("href", "/student/jobs");
  });
});
