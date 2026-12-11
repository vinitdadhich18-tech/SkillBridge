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
import { RESUME_MAX_BYTES } from "../../utils/constants.js";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

function mockAuthenticatedStudent(overrides = {}) {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, "student-jwt");
  const student = {
    _id: "s1",
    name: "Alice Student",
    email: "alice@example.com",
    role: "student",
    bio: "",
    college: "",
    branch: "",
    skills: [],
    resume: { url: "" },
    profilePicture: { url: "" },
    ...overrides,
  };

  server.use(
    http.get("*/api/auth/profile", () =>
      HttpResponse.json({ success: true, user: student })
    )
  );
  return student;
}

describe("FE-04: Student Dashboard, Profile Editing & File Uploads", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders Student Dashboard with derived profile completeness and navigation links", async () => {
    mockAuthenticatedStudent({
      bio: "Backend learner",
      skills: ["JavaScript", "Node.js"],
      resume: { url: "https://res.cloudinary.com/test/resume.pdf" },
    });
    server.use(
      http.get("*/api/jobs/recommended", () =>
        HttpResponse.json({
          success: true,
          count: 1,
          jobs: [
            {
              _id: "rec-1",
              title: "Node.js Intern",
              company: "Acme",
              location: "Remote",
              matchPercentage: 100,
            },
          ],
        })
      ),
      http.get("*/api/applications/my", () =>
        HttpResponse.json({
          success: true,
          count: 1,
          applications: [
            {
              _id: "app-1",
              status: "Shortlisted",
              job: { _id: "j1", title: "Frontend Intern", company: "Beta" },
            },
          ],
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/student"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Student Dashboard" })
    ).toBeInTheDocument();
    // 3 of 7 complete = 43%
    expect(screen.getByText(/Profile Completeness: 43%/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "43");
    expect(screen.getByText(/3 of 7 profile sections completed\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit profile" })).toHaveAttribute(
      "href",
      "/student/profile"
    );
    expect(await screen.findByRole("link", { name: "Node.js Intern" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Frontend Intern" })).toBeInTheDocument();
  });

  it("validates profile fields and TagInput (trimming & deduplication) and saves updates", async () => {
    const student = mockAuthenticatedStudent({
      skills: ["JavaScript"],
    });

    let updateCalls = 0;
    server.use(
      http.put("*/api/auth/profile", async ({ request }) => {
        updateCalls += 1;
        const body = await request.json();
        expect(body.bio).toBe("Full-stack engineer");
        expect(body.graduationYear).toBe(2026);
        expect(body.skills).toEqual(["JavaScript", "React"]);
        return HttpResponse.json({
          success: true,
          message: "Profile updated successfully",
          user: { ...student, ...body },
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
      <MemoryRouter initialEntries={["/student/profile"]}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Student Profile" })
    ).toBeInTheDocument();

    // Invalid URL & graduation year
    fireEvent.change(screen.getByLabelText("GitHub URL"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.change(screen.getByLabelText("Graduation year"), {
      target: { value: "1800" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));

    expect(
      await screen.findByText("Please enter a valid GitHub URL (http:// or https://).")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Graduation year must be an integer between 1950 and 2100.")
    ).toBeInTheDocument();

    // Fix fields + test TagInput deduplication
    fireEvent.change(screen.getByLabelText("GitHub URL"), {
      target: { value: "https://github.com/alice" },
    });
    fireEvent.change(screen.getByLabelText("Graduation year"), {
      target: { value: "2026" },
    });
    fireEvent.change(screen.getByLabelText("Bio"), {
      target: { value: "  Full-stack engineer  " },
    });

    // Duplicate skill rejected
    fireEvent.change(screen.getByLabelText("Skills"), {
      target: { value: "javascript" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Skill already added.")).toBeInTheDocument();

    // New skill added
    fireEvent.change(screen.getByLabelText("Skills"), {
      target: { value: "  React  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("React")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));

    expect(
      await screen.findByText("Profile updated successfully!")
    ).toBeInTheDocument();
    expect(updateCalls).toBe(1);
    expect(screen.getByRole("button", { name: "Redirecting..." })).toBeDisabled();

    // Automatically navigates back to Student Dashboard after ~2 seconds
    expect(
      await screen.findByRole(
        "heading",
        { name: "Student Dashboard" },
        { timeout: 3500 }
      )
    ).toBeInTheDocument();
    expect(await screen.findByText("No matching jobs found yet.")).toBeInTheDocument();
  });

  it("preserves form values and shows server error when profile update fails", async () => {
    mockAuthenticatedStudent({ bio: "Original bio" });

    server.use(
      http.put("*/api/auth/profile", () =>
        HttpResponse.json(
          { success: false, message: "Profile save rejected by server" },
          { status: 400 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/student/profile"]}>
        <App />
      </MemoryRouter>
    );

    const bioInput = await screen.findByLabelText("Bio");
    fireEvent.change(bioInput, { target: { value: "Unsaved edit" } });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Profile save rejected by server"
    );
    expect(screen.getByLabelText("Bio")).toHaveValue("Unsaved edit");
    expect(
      screen.getByRole("heading", { name: "Student Profile" })
    ).toBeInTheDocument();
  });

  it("rejects wrong file types and oversized files client-side without calling the API", async () => {
    mockAuthenticatedStudent();
    let apiCalled = false;
    server.use(
      http.put("*/api/auth/upload-resume", () => {
        apiCalled = true;
        return HttpResponse.json({ success: true });
      })
    );

    render(
      <MemoryRouter initialEntries={["/student/profile"]}>
        <App />
      </MemoryRouter>
    );

    const resumeInput = await screen.findByLabelText("Resume (PDF)");

    // Wrong MIME type
    const badFile = new File(["hello"], "resume.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    fireEvent.change(resumeInput, { target: { files: [badFile] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only PDF files are allowed!"
    );
    expect(apiCalled).toBe(false);

    // Oversized PDF (> 2 MB)
    const bigPdf = new File([new Uint8Array(RESUME_MAX_BYTES + 1)], "big.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(resumeInput, { target: { files: [bigPdf] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Resume must be 2 MB or smaller."
    );
    expect(apiCalled).toBe(false);
  });

  it("uploads valid resume and profile picture and preserves old link on server failure", async () => {
    const student = mockAuthenticatedStudent({
      resume: { url: "https://res.cloudinary.com/test/old.pdf" },
    });

    server.use(
      http.put("*/api/auth/upload-resume", () =>
        HttpResponse.json({
          success: true,
          message: "Resume uploaded successfully",
          user: {
            ...student,
            resume: { url: "https://res.cloudinary.com/test/new.pdf" },
          },
        })
      ),
      http.put("*/api/auth/upload-profile-picture", () =>
        HttpResponse.json(
          { success: false, message: "Cloudinary temporary failure" },
          { status: 500 }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/student/profile"]}>
        <App />
      </MemoryRouter>
    );

    const resumeLinkBefore = await screen.findByRole("link", {
      name: "View uploaded resume (PDF)",
    });
    expect(resumeLinkBefore).toHaveAttribute(
      "href",
      "https://res.cloudinary.com/test/old.pdf"
    );

    const validPdf = new File(["%PDF-1.4"], "resume.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText("Resume (PDF)"), {
      target: { files: [validPdf] },
    });

    expect(
      await screen.findByText("Resume uploaded successfully")
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: "View uploaded resume (PDF)" })
      ).toHaveAttribute("href", "https://res.cloudinary.com/test/new.pdf");
    });

    const validPng = new File(["png"], "avatar.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Profile picture"), {
      target: { files: [validPng] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cloudinary temporary failure"
    );
  });
});
