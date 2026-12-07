// Set test-only environment variables before importing app or models
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-skillbridge";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";
delete process.env.MONGO_URI;

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert");
const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/User");
const { connectTestDB, clearTestDB, disconnectTestDB } = require("./helpers/db");

describe("BE-01B1: Authentication Integration Tests", () => {
    before(async () => {
        await connectTestDB();
    });

    after(async () => {
        await disconnectTestDB();
    });

    beforeEach(async () => {
        await clearTestDB();
    });

    // ==========================================
    // A. SIGNUP TESTS
    // ==========================================
    describe("A. Signup (/api/auth/signup)", () => {
        const validSignupPayload = {
            name: "John Doe",
            email: "john.doe@example.com",
            password: "password123"
        };

        it("1. Successful signup returns HTTP 201 with public user data and JWT token", async () => {
            const res = await request(app)
                .post("/api/auth/signup")
                .send(validSignupPayload);

            assert.strictEqual(res.status, 201);
            assert.strictEqual(res.body.success, true);
            assert.strictEqual(res.body.message, "User created successfully!");

            // Verify JWT token
            assert.strictEqual(typeof res.body.token, "string");
            const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
            assert.ok(decoded.id);

            // Verify public user fields
            assert.ok(res.body.user);
            assert.ok(res.body.user.id);
            assert.strictEqual(res.body.user.name, validSignupPayload.name);
            assert.strictEqual(res.body.user.email, validSignupPayload.email);
            assert.strictEqual(res.body.user.role, "student");

            // Verify password or hash is never exposed in response
            assert.strictEqual(res.body.user.password, undefined);
            assert.strictEqual(res.body.password, undefined);
        });

        it("2. Password is saved as a secure bcrypt hash in the database", async () => {
            await request(app)
                .post("/api/auth/signup")
                .send(validSignupPayload);

            const dbUser = await User.findOne({ email: validSignupPayload.email });
            assert.ok(dbUser, "User should be persisted in database");

            // Stored password must not equal plain-text password
            assert.notStrictEqual(dbUser.password, validSignupPayload.password);

            // bcrypt.compare must verify the stored hash matches original password
            const isMatch = await bcrypt.compare(validSignupPayload.password, dbUser.password);
            assert.strictEqual(isMatch, true);
        });

        it("3. Newly created user receives the default 'student' role from the schema", async () => {
            await request(app)
                .post("/api/auth/signup")
                .send(validSignupPayload);

            const dbUser = await User.findOne({ email: validSignupPayload.email });
            assert.ok(dbUser);
            assert.strictEqual(dbUser.role, "student");
        });

        it("4. Invalid signup data returns HTTP 400 validation error", async () => {
            // Missing name
            const res1 = await request(app)
                .post("/api/auth/signup")
                .send({
                    email: "test@example.com",
                    password: "password123"
                });
            assert.strictEqual(res1.status, 400);
            assert.strictEqual(res1.body.success, false);
            assert.ok(typeof res1.body.message === "string");

            // Short name (< 3 chars)
            const res2 = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Jo",
                    email: "test@example.com",
                    password: "password123"
                });
            assert.strictEqual(res2.status, 400);
            assert.strictEqual(res2.body.success, false);

            // Invalid email format
            const res3 = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Valid Name",
                    email: "not-an-email",
                    password: "password123"
                });
            assert.strictEqual(res3.status, 400);
            assert.strictEqual(res3.body.success, false);

            // Short password (< 8 chars)
            const res4 = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Valid Name",
                    email: "valid@example.com",
                    password: "short"
                });
            assert.strictEqual(res4.status, 400);
            assert.strictEqual(res4.body.success, false);
        });

        it("5. Duplicate email registration returns HTTP 409 and does not duplicate account", async () => {
            // First registration
            const res1 = await request(app)
                .post("/api/auth/signup")
                .send(validSignupPayload);
            assert.strictEqual(res1.status, 201);

            // Second registration with the same email
            const res2 = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Another Name",
                    email: validSignupPayload.email,
                    password: "anotherPassword123"
                });

            assert.strictEqual(res2.status, 409);
            assert.strictEqual(res2.body.success, false);
            assert.strictEqual(res2.body.message, "Email already registered");

            // Confirm only one account exists in database
            const userCount = await User.countDocuments({ email: validSignupPayload.email });
            assert.strictEqual(userCount, 1);
        });

        it("6. Explicit student role creates a student account", async () => {
            const res = await request(app)
                .post("/api/auth/signup")
                .send({
                    ...validSignupPayload,
                    email: "explicit.student@example.com",
                    role: "student"
                });

            assert.strictEqual(res.status, 201);
            assert.strictEqual(res.body.user.role, "student");

            const dbUser = await User.findOne({ email: "explicit.student@example.com" });
            assert.strictEqual(dbUser.role, "student");
        });

        it("7. Recruiter signup with valid invitation code succeeds and never stores or returns code", async () => {
            const prevCode = process.env.RECRUITER_SIGNUP_CODE;
            process.env.RECRUITER_SIGNUP_CODE = "SECRET-REC-2026";

            try {
                const res = await request(app)
                    .post("/api/auth/signup")
                    .send({
                        name: "Recruiter Jane",
                        email: "recruiter.jane@example.com",
                        password: "password123",
                        role: "recruiter",
                        recruiterCode: "SECRET-REC-2026"
                    });

                assert.strictEqual(res.status, 201);
                assert.strictEqual(res.body.success, true);
                assert.strictEqual(res.body.user.role, "recruiter");
                assert.strictEqual(res.body.recruiterCode, undefined);
                assert.strictEqual(res.body.user.recruiterCode, undefined);

                const dbUser = await User.findOne({ email: "recruiter.jane@example.com" }).lean();
                assert.ok(dbUser);
                assert.strictEqual(dbUser.role, "recruiter");
                assert.strictEqual(dbUser.recruiterCode, undefined);
            } finally {
                if (prevCode === undefined) {
                    delete process.env.RECRUITER_SIGNUP_CODE;
                } else {
                    process.env.RECRUITER_SIGNUP_CODE = prevCode;
                }
            }
        });

        it("8. Recruiter signup without invitation code is rejected with HTTP 400", async () => {
            const prevCode = process.env.RECRUITER_SIGNUP_CODE;
            process.env.RECRUITER_SIGNUP_CODE = "SECRET-REC-2026";

            try {
                const res = await request(app)
                    .post("/api/auth/signup")
                    .send({
                        name: "Recruiter NoCode",
                        email: "nocode@example.com",
                        password: "password123",
                        role: "recruiter"
                    });

                assert.strictEqual(res.status, 400);
                assert.strictEqual(res.body.success, false);
                const dbUser = await User.findOne({ email: "nocode@example.com" });
                assert.strictEqual(dbUser, null);
            } finally {
                if (prevCode === undefined) {
                    delete process.env.RECRUITER_SIGNUP_CODE;
                } else {
                    process.env.RECRUITER_SIGNUP_CODE = prevCode;
                }
            }
        });

        it("9. Recruiter signup with incorrect invitation code is rejected with HTTP 403", async () => {
            const prevCode = process.env.RECRUITER_SIGNUP_CODE;
            process.env.RECRUITER_SIGNUP_CODE = "SECRET-REC-2026";

            try {
                const res = await request(app)
                    .post("/api/auth/signup")
                    .send({
                        name: "Recruiter BadCode",
                        email: "badcode@example.com",
                        password: "password123",
                        role: "recruiter",
                        recruiterCode: "WRONG-CODE"
                    });

                assert.strictEqual(res.status, 403);
                assert.strictEqual(res.body.success, false);
                const dbUser = await User.findOne({ email: "badcode@example.com" });
                assert.strictEqual(dbUser, null);
            } finally {
                if (prevCode === undefined) {
                    delete process.env.RECRUITER_SIGNUP_CODE;
                } else {
                    process.env.RECRUITER_SIGNUP_CODE = prevCode;
                }
            }
        });

        it("10. Recruiter signup when RECRUITER_SIGNUP_CODE is not configured is rejected with HTTP 403", async () => {
            const prevCode = process.env.RECRUITER_SIGNUP_CODE;
            delete process.env.RECRUITER_SIGNUP_CODE;

            try {
                const res = await request(app)
                    .post("/api/auth/signup")
                    .send({
                        name: "Recruiter Disabled",
                        email: "disabled@example.com",
                        password: "password123",
                        role: "recruiter",
                        recruiterCode: "ANY-CODE"
                    });

                assert.strictEqual(res.status, 403);
                assert.strictEqual(res.body.success, false);
                const dbUser = await User.findOne({ email: "disabled@example.com" });
                assert.strictEqual(dbUser, null);
            } finally {
                if (prevCode !== undefined) {
                    process.env.RECRUITER_SIGNUP_CODE = prevCode;
                }
            }
        });

        it("11. Unsupported role on signup is rejected with HTTP 400", async () => {
            const res = await request(app)
                .post("/api/auth/signup")
                .send({
                    name: "Admin Attempt",
                    email: "admin@example.com",
                    password: "password123",
                    role: "admin"
                });

            assert.strictEqual(res.status, 400);
            assert.strictEqual(res.body.success, false);
            const dbUser = await User.findOne({ email: "admin@example.com" });
            assert.strictEqual(dbUser, null);
        });
    });

    // ==========================================
    // B. LOGIN TESTS
    // ==========================================
    describe("B. Login (/api/auth/login)", () => {
        const userCredentials = {
            name: "Alice Smith",
            email: "alice@example.com",
            password: "securePassword123"
        };

        beforeEach(async () => {
            await request(app)
                .post("/api/auth/signup")
                .send(userCredentials);
        });

        it("1. Successful login returns HTTP 200 with JWT and public user info without password", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({
                    email: userCredentials.email,
                    password: userCredentials.password
                });

            assert.strictEqual(res.status, 200);
            assert.strictEqual(res.body.success, true);
            assert.strictEqual(res.body.message, "Login Successful");

            // Verify JWT
            assert.strictEqual(typeof res.body.token, "string");
            const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
            assert.ok(decoded.id);

            // Verify public user info
            assert.ok(res.body.user);
            assert.ok(res.body.user.id);
            assert.strictEqual(res.body.user.name, userCredentials.name);
            assert.strictEqual(res.body.user.email, userCredentials.email);
            assert.strictEqual(res.body.user.role, "student");

            // Verify password or hash is never exposed
            assert.strictEqual(res.body.user.password, undefined);
            assert.strictEqual(res.body.password, undefined);
        });

        it("2. Incorrect password returns HTTP 401 Invalid Credentials", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({
                    email: userCredentials.email,
                    password: "wrongPassword456"
                });

            assert.strictEqual(res.status, 401);
            assert.strictEqual(res.body.success, false);
            assert.strictEqual(res.body.message, "Invalid Credentials");
        });

        it("3. Nonexistent user returns generic HTTP 401 Invalid Credentials", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "nonexistent@example.com",
                    password: "password123"
                });

            assert.strictEqual(res.status, 401);
            assert.strictEqual(res.body.success, false);
            assert.strictEqual(res.body.message, "Invalid Credentials");
        });

        it("4. Invalid login request returns HTTP 400 validation error", async () => {
            // Missing password
            const res1 = await request(app)
                .post("/api/auth/login")
                .send({ email: userCredentials.email });
            assert.strictEqual(res1.status, 400);
            assert.strictEqual(res1.body.success, false);

            // Invalid email format
            const res2 = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "not-an-email",
                    password: "password123"
                });
            assert.strictEqual(res2.status, 400);
            assert.strictEqual(res2.body.success, false);

            // Short password (< 8 chars)
            const res3 = await request(app)
                .post("/api/auth/login")
                .send({
                    email: userCredentials.email,
                    password: "short"
                });
            assert.strictEqual(res3.status, 400);
            assert.strictEqual(res3.body.success, false);
        });

        it("5. Successful recruiter login returns actual recruiter role", async () => {
            const prevCode = process.env.RECRUITER_SIGNUP_CODE;
            process.env.RECRUITER_SIGNUP_CODE = "REC-LOGIN-CODE";

            try {
                await request(app)
                    .post("/api/auth/signup")
                    .send({
                        name: "Recruiter Bob",
                        email: "recruiter.bob@example.com",
                        password: "password123",
                        role: "recruiter",
                        recruiterCode: "REC-LOGIN-CODE"
                    });

                const res = await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: "recruiter.bob@example.com",
                        password: "password123"
                    });

                assert.strictEqual(res.status, 200);
                assert.strictEqual(res.body.user.role, "recruiter");
            } finally {
                if (prevCode === undefined) {
                    delete process.env.RECRUITER_SIGNUP_CODE;
                } else {
                    process.env.RECRUITER_SIGNUP_CODE = prevCode;
                }
            }
        });
    });

    // ==========================================
    // C. GET PROFILE TESTS
    // ==========================================
    describe("C. Get Profile (/api/auth/profile)", () => {
        let authToken;
        let userId;
        const profileUser = {
            name: "Bob Johnson",
            email: "bob@example.com",
            password: "bobPassword123"
        };

        beforeEach(async () => {
            const signupRes = await request(app)
                .post("/api/auth/signup")
                .send(profileUser);
            authToken = signupRes.body.token;
            userId = signupRes.body.user.id;
        });

        it("1. Successful profile retrieval with valid JWT returns HTTP 200 without password or Cloudinary public_id", async () => {
            await User.findByIdAndUpdate(userId, {
                resume: {
                    url: "https://res.cloudinary.com/test/resume.pdf",
                    public_id: "SkillBridge/Resumes/secret_resume_id"
                },
                profilePicture: {
                    url: "https://res.cloudinary.com/test/avatar.png",
                    public_id: "SkillBridge/ProfilePictures/secret_pic_id"
                }
            });

            const res = await request(app)
                .get("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`);

            assert.strictEqual(res.status, 200);
            assert.strictEqual(res.body.success, true);
            assert.strictEqual(res.body.message, "Profile fetched successfully");

            // Verify user profile details
            assert.ok(res.body.user);
            assert.strictEqual(res.body.user._id.toString(), userId);
            assert.strictEqual(res.body.user.name, profileUser.name);
            assert.strictEqual(res.body.user.email, profileUser.email);
            assert.strictEqual(res.body.user.role, "student");

            // Verify asset URLs are preserved while password and public_id are excluded
            assert.strictEqual(res.body.user.password, undefined);
            assert.strictEqual(res.body.user.resume.url, "https://res.cloudinary.com/test/resume.pdf");
            assert.strictEqual(res.body.user.resume.public_id, undefined);
            assert.strictEqual(res.body.user.profilePicture.url, "https://res.cloudinary.com/test/avatar.png");
            assert.strictEqual(res.body.user.profilePicture.public_id, undefined);
        });

        it("2. Missing or invalid authentication returns HTTP 401", async () => {
            // Missing token
            const resNoToken = await request(app).get("/api/auth/profile");
            assert.strictEqual(resNoToken.status, 401);
            assert.strictEqual(resNoToken.body.success, false);
            assert.strictEqual(resNoToken.body.message, "Access Denied. No token provided.");

            // Invalid token
            const resInvalidToken = await request(app)
                .get("/api/auth/profile")
                .set("Authorization", "Bearer invalid.jwt.token");
            assert.strictEqual(resInvalidToken.status, 401);
            assert.strictEqual(resInvalidToken.body.success, false);
            assert.strictEqual(resInvalidToken.body.message, "Invalid or Expired Token");
        });

        it("3. User not found returns HTTP 404 when valid JWT contains nonexistent ID", async () => {
            const nonExistentId = new mongoose.Types.ObjectId();
            const tokenWithNonExistentUser = jwt.sign(
                { id: nonExistentId },
                process.env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            const res = await request(app)
                .get("/api/auth/profile")
                .set("Authorization", `Bearer ${tokenWithNonExistentUser}`);

            assert.strictEqual(res.status, 404);
            assert.strictEqual(res.body.success, false);
            assert.strictEqual(res.body.message, "User not found");
        });
    });

    // ==========================================
    // D. UPDATE PROFILE TESTS
    // ==========================================
    describe("D. Update Profile (/api/auth/profile)", () => {
        let authToken;
        let userId;
        const initialUser = {
            name: "Carol White",
            email: "carol@example.com",
            password: "carolPassword123"
        };

        beforeEach(async () => {
            const signupRes = await request(app)
                .post("/api/auth/signup")
                .send(initialUser);
            authToken = signupRes.body.token;
            userId = signupRes.body.user.id;
        });

        it("1. Successful profile update returns HTTP 200, persists supported fields, and omits Cloudinary public_id", async () => {
            await User.findByIdAndUpdate(userId, {
                resume: {
                    url: "https://res.cloudinary.com/test/carol_resume.pdf",
                    public_id: "SkillBridge/Resumes/carol_secret"
                },
                profilePicture: {
                    url: "https://res.cloudinary.com/test/carol_pic.png",
                    public_id: "SkillBridge/ProfilePictures/carol_secret"
                }
            });

            const updatePayload = {
                bio: "Aspiring Full-Stack Software Engineer",
                college: "Tech University",
                branch: "Computer Science",
                graduationYear: 2026,
                github: "https://github.com/carolwhite",
                linkedin: "https://linkedin.com/in/carolwhite",
                portfolio: "https://carolwhite.dev",
                skills: ["JavaScript", "TypeScript", "Node.js", "Express", "MongoDB"]
            };

            const res = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send(updatePayload);

            assert.strictEqual(res.status, 200);
            assert.strictEqual(res.body.success, true);
            assert.strictEqual(res.body.message, "Profile updated successfully");

            // Verify returned response contains updated values and omits public_id
            assert.ok(res.body.user);
            assert.strictEqual(res.body.user.bio, updatePayload.bio);
            assert.strictEqual(res.body.user.college, updatePayload.college);
            assert.strictEqual(res.body.user.branch, updatePayload.branch);
            assert.strictEqual(res.body.user.graduationYear, updatePayload.graduationYear);
            assert.strictEqual(res.body.user.github, updatePayload.github);
            assert.strictEqual(res.body.user.linkedin, updatePayload.linkedin);
            assert.strictEqual(res.body.user.portfolio, updatePayload.portfolio);
            assert.deepStrictEqual(res.body.user.skills, updatePayload.skills);
            assert.strictEqual(res.body.user.password, undefined);
            assert.strictEqual(res.body.user.resume.url, "https://res.cloudinary.com/test/carol_resume.pdf");
            assert.strictEqual(res.body.user.resume.public_id, undefined);
            assert.strictEqual(res.body.user.profilePicture.url, "https://res.cloudinary.com/test/carol_pic.png");
            assert.strictEqual(res.body.user.profilePicture.public_id, undefined);

            // Verify persistence in actual database (including internal public_id)
            const dbUser = await User.findById(userId);
            assert.strictEqual(dbUser.bio, updatePayload.bio);
            assert.strictEqual(dbUser.college, updatePayload.college);
            assert.strictEqual(dbUser.graduationYear, updatePayload.graduationYear);
            assert.deepStrictEqual(dbUser.skills, updatePayload.skills);
            assert.strictEqual(dbUser.resume.public_id, "SkillBridge/Resumes/carol_secret");
            assert.strictEqual(dbUser.profilePicture.public_id, "SkillBridge/ProfilePictures/carol_secret");
        });

        it("2. Attempting to modify password, role, or email through profile update is rejected with HTTP 400", async () => {
            const originalDbUser = await User.findById(userId);
            const originalPasswordHash = originalDbUser.password;

            const resPassword = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    bio: "Updated bio",
                    password: "newAttemptedPassword999"
                });
            assert.strictEqual(resPassword.status, 400);
            assert.strictEqual(resPassword.body.success, false);

            const resRole = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    bio: "Trying to escalate to recruiter",
                    role: "recruiter"
                });
            assert.strictEqual(resRole.status, 400);
            assert.strictEqual(resRole.body.success, false);

            const resEmail = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    email: "hijack@example.com"
                });
            assert.strictEqual(resEmail.status, 400);
            assert.strictEqual(resEmail.body.success, false);

            // Verify password, role, and email remain completely unchanged in DB
            const reloadedDbUser = await User.findById(userId);
            assert.strictEqual(reloadedDbUser.password, originalPasswordHash);
            assert.strictEqual(reloadedDbUser.role, "student");
            assert.strictEqual(reloadedDbUser.email, initialUser.email);
        });

        it("3. Missing authentication returns HTTP 401", async () => {
            const res = await request(app)
                .put("/api/auth/profile")
                .send({ bio: "Unauthorized bio update" });

            assert.strictEqual(res.status, 401);
            assert.strictEqual(res.body.success, false);
            assert.strictEqual(res.body.message, "Access Denied. No token provided.");
        });

        it("4. Nonexistent user returns HTTP 404 User not found", async () => {
            const nonExistentId = new mongoose.Types.ObjectId();
            const tokenWithNonExistentUser = jwt.sign(
                { id: nonExistentId },
                process.env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            const res = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${tokenWithNonExistentUser}`)
                .send({ bio: "Ghost user update" });

            assert.strictEqual(res.status, 404);
            assert.strictEqual(res.body.success, false);
            assert.strictEqual(res.body.message, "User not found");
        });

        it("5. Partial profile update modifies only supplied fields and preserves existing ones", async () => {
            await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    college: "Initial College",
                    skills: ["JavaScript"]
                });

            const res = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    bio: "Updated bio only"
                });

            assert.strictEqual(res.status, 200);
            assert.strictEqual(res.body.user.bio, "Updated bio only");
            assert.strictEqual(res.body.user.college, "Initial College");
            assert.deepStrictEqual(res.body.user.skills, ["JavaScript"]);
        });

        it("6. Invalid graduationYear, invalid field types, and invalid URLs are rejected with HTTP 400", async () => {
            // Non-integer graduationYear
            const resFloatYear = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ graduationYear: 2026.5 });
            assert.strictEqual(resFloatYear.status, 400);

            // Out-of-range graduationYear
            const resOldYear = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ graduationYear: 1800 });
            assert.strictEqual(resOldYear.status, 400);

            // Wrong type for skills (string instead of array)
            const resBadSkills = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ skills: "Node.js" });
            assert.strictEqual(resBadSkills.status, 400);

            // Wrong type for bio
            const resBadBio = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ bio: 12345 });
            assert.strictEqual(resBadBio.status, 400);

            // Invalid URL format
            const resBadUrl = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ github: "not-a-valid-url" });
            assert.strictEqual(resBadUrl.status, 400);

            // Unsafe URL scheme
            const resJsUrl = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ portfolio: "javascript:alert(1)" });
            assert.strictEqual(resJsUrl.status, 400);
        });

        it("7. Empty profile update {} succeeds with HTTP 200 and leaves profile unchanged", async () => {
            await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({ bio: "Keep me" });

            const res = await request(app)
                .put("/api/auth/profile")
                .set("Authorization", `Bearer ${authToken}`)
                .send({});

            assert.strictEqual(res.status, 200);
            assert.strictEqual(res.body.success, true);
            assert.strictEqual(res.body.user.bio, "Keep me");
        });
    });
});
