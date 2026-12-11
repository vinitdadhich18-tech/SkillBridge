const os = require("os");
const path = require("path");

const TEST_UPLOAD_DIR = path.join(os.tmpdir(), `skillbridge-upload-test-${process.pid}`);
process.env.UPLOAD_TEMP_DIR = TEST_UPLOAD_DIR;

// Set test-only environment variables before importing app or models
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-skillbridge";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";
delete process.env.MONGO_URI;

const fs = require("fs");
const { describe, it, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const cloudinary = require("../config/cloudinary");
const { connectTestDB, clearTestDB, disconnectTestDB } = require("./helpers/db");

const UPLOAD_DIR = TEST_UPLOAD_DIR;

describe("BE-02C: Upload Safety, Cloudinary Ordering & Tests", () => {
    let originalUpload;
    let originalDestroy;
    let originalUserSave;
    let uploadsBefore;

    before(async () => {
        await connectTestDB();
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    });

    after(async () => {
        await disconnectTestDB();
        fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
    });

    beforeEach(async () => {
        await clearTestDB();
        originalUpload = cloudinary.uploader.upload;
        originalDestroy = cloudinary.uploader.destroy;
        originalUserSave = User.prototype.save;
        uploadsBefore = new Set(fs.readdirSync(UPLOAD_DIR));
    });

    afterEach(() => {
        cloudinary.uploader.upload = originalUpload;
        cloudinary.uploader.destroy = originalDestroy;
        User.prototype.save = originalUserSave;

        // Ensure no temporary files leaked during test execution
        const uploadsAfter = fs.readdirSync(UPLOAD_DIR);
        const leakedFiles = uploadsAfter.filter((f) => !uploadsBefore.has(f));
        assert.deepEqual(leakedFiles, [], `Temporary upload files were not cleaned up: ${leakedFiles.join(", ")}`);
    });

    const createTestUser = async ({
        name = "Test User",
        email = `user-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
        password = "password123",
        role = "student",
        resume,
        profilePicture
    } = {}) => {
        const hashedPassword = await bcrypt.hash(password, 10);
        const userData = {
            name,
            email,
            password: hashedPassword,
            role
        };
        if (resume !== undefined) userData.resume = resume;
        if (profilePicture !== undefined) userData.profilePicture = profilePicture;

        const user = await User.create(userData);
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: "1d"
        });
        return { user, token };
    };

    describe("PUT /api/auth/upload-resume", () => {
        it("Student uploads a valid PDF resume, stores public_id in DB, hides public_id in response, and cleans temp file", async () => {
            const { user, token } = await createTestUser({ role: "student" });
            let uploadedPathSeen = null;

            cloudinary.uploader.upload = async (filePath, options) => {
                uploadedPathSeen = filePath;
                assert.equal(options.resource_type, "raw");
                assert.equal(options.folder, "SkillBridge/Resumes");
                assert.equal(fs.existsSync(filePath), true);
                return {
                    secure_url: "https://res.cloudinary.com/test-cloud/raw/upload/v1/SkillBridge/Resumes/new_resume.pdf",
                    public_id: "SkillBridge/Resumes/new_resume"
                };
            };

            let destroyCalled = false;
            cloudinary.uploader.destroy = async () => {
                destroyCalled = true;
                return { result: "ok" };
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4 sample resume"), {
                    filename: "../../evil-path-resume.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 200);
            assert.equal(res.body.success, true);
            assert.equal(res.body.message, "Resume uploaded successfully");
            assert.equal(
                res.body.user.resume.url,
                "https://res.cloudinary.com/test-cloud/raw/upload/v1/SkillBridge/Resumes/new_resume.pdf"
            );
            assert.equal(res.body.user.resume.public_id, undefined);
            assert.equal(destroyCalled, false);
            assert.ok(uploadedPathSeen);
            assert.equal(fs.existsSync(uploadedPathSeen), false);

            const dbUser = await User.findById(user._id);
            assert.equal(
                dbUser.resume.url,
                "https://res.cloudinary.com/test-cloud/raw/upload/v1/SkillBridge/Resumes/new_resume.pdf"
            );
            assert.equal(dbUser.resume.public_id, "SkillBridge/Resumes/new_resume");
        });

        it("Recruiter cannot upload a resume (rejected with HTTP 403 and Cloudinary not called)", async () => {
            const { token } = await createTestUser({ role: "recruiter" });
            let uploadCalled = false;
            cloudinary.uploader.upload = async () => {
                uploadCalled = true;
                return {};
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4"), {
                    filename: "resume.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 403);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Access denied. student access required.");
            assert.equal(uploadCalled, false);
        });

        it("Missing resume file returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`);

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Please upload a PDF resume");
        });

        it("Invalid resume file type (non-PDF) returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("plain text"), {
                    filename: "resume.txt",
                    contentType: "text/plain"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Only PDF files are allowed!");
        });

        it("Oversized resume (> 2 MB) returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });
            const oversizedPdf = Buffer.alloc(2 * 1024 * 1024 + 1, 0x25);

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", oversizedPdf, {
                    filename: "huge.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Uploaded file exceeds the maximum allowed size");
        });

        it("Replacing resume deletes old Cloudinary asset ONLY after DB update succeeds", async () => {
            const { user, token } = await createTestUser({
                role: "student",
                resume: {
                    url: "https://res.cloudinary.com/test-cloud/raw/upload/old.pdf",
                    public_id: "SkillBridge/Resumes/old_resume"
                }
            });

            const callOrder = [];

            cloudinary.uploader.upload = async () => {
                callOrder.push("upload");
                return {
                    secure_url: "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf",
                    public_id: "SkillBridge/Resumes/new_resume"
                };
            };

            User.prototype.save = async function (...args) {
                callOrder.push("dbSave");
                return originalUserSave.apply(this, args);
            };

            cloudinary.uploader.destroy = async (publicId, options) => {
                callOrder.push(`destroy:${publicId}`);
                assert.equal(options.resource_type, "raw");
                return { result: "ok" };
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4 replacement"), {
                    filename: "new.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 200);
            assert.deepEqual(callOrder, [
                "upload",
                "dbSave",
                "destroy:SkillBridge/Resumes/old_resume"
            ]);

            const dbUser = await User.findById(user._id);
            assert.equal(dbUser.resume.public_id, "SkillBridge/Resumes/new_resume");
        });

        it("Cloudinary upload failure preserves old DB reference and does not delete old Cloudinary asset", async () => {
            const { user, token } = await createTestUser({
                role: "student",
                resume: {
                    url: "https://res.cloudinary.com/test-cloud/raw/upload/old.pdf",
                    public_id: "SkillBridge/Resumes/old_resume"
                }
            });

            cloudinary.uploader.upload = async () => {
                throw new Error("Cloudinary outage");
            };

            let destroyCalled = false;
            cloudinary.uploader.destroy = async () => {
                destroyCalled = true;
                return { result: "ok" };
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4 failed"), {
                    filename: "fail.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 500);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Internal Server Error");
            assert.equal(destroyCalled, false);

            const dbUser = await User.findById(user._id);
            assert.equal(dbUser.resume.url, "https://res.cloudinary.com/test-cloud/raw/upload/old.pdf");
            assert.equal(dbUser.resume.public_id, "SkillBridge/Resumes/old_resume");
        });

        it("DB update failure rolls back newly uploaded Cloudinary asset and preserves old DB reference", async () => {
            const { user, token } = await createTestUser({
                role: "student",
                resume: {
                    url: "https://res.cloudinary.com/test-cloud/raw/upload/old.pdf",
                    public_id: "SkillBridge/Resumes/old_resume"
                }
            });

            cloudinary.uploader.upload = async () => ({
                secure_url: "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf",
                public_id: "SkillBridge/Resumes/new_orphaned_resume"
            });

            User.prototype.save = async () => {
                throw new Error("Simulated MongoDB write failure");
            };

            const destroyedIds = [];
            cloudinary.uploader.destroy = async (publicId, options) => {
                destroyedIds.push({ publicId, resourceType: options && options.resource_type });
                return { result: "ok" };
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4 db-fail"), {
                    filename: "dbfail.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 500);
            assert.deepEqual(destroyedIds, [
                { publicId: "SkillBridge/Resumes/new_orphaned_resume", resourceType: "raw" }
            ]);

            const dbUser = await User.findById(user._id);
            assert.equal(dbUser.resume.public_id, "SkillBridge/Resumes/old_resume");
        });

        it("Old Cloudinary asset deletion failure does not invalidate a successful replacement", async () => {
            const { user, token } = await createTestUser({
                role: "student",
                resume: {
                    url: "https://res.cloudinary.com/test-cloud/raw/upload/old.pdf",
                    public_id: "SkillBridge/Resumes/old_resume"
                }
            });

            cloudinary.uploader.upload = async () => ({
                secure_url: "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf",
                public_id: "SkillBridge/Resumes/new_resume"
            });

            cloudinary.uploader.destroy = async () => {
                throw new Error("Cloudinary destroy transient failure");
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("%PDF-1.4 replace"), {
                    filename: "replace.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 200);
            assert.equal(res.body.success, true);
            assert.equal(res.body.user.resume.url, "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf");
            assert.equal(res.body.user.resume.public_id, undefined);

            const dbUser = await User.findById(user._id);
            assert.equal(dbUser.resume.public_id, "SkillBridge/Resumes/new_resume");
        });
    });

    describe("PUT /api/auth/upload-profile-picture", () => {
        it("Authenticated user (recruiter or student) uploads a valid PNG profile picture and hides public_id", async () => {
            const { user, token } = await createTestUser({ role: "recruiter" });

            cloudinary.uploader.upload = async (filePath, options) => {
                assert.equal(options.folder, "SkillBridge/ProfilePictures");
                assert.equal(fs.existsSync(filePath), true);
                return {
                    secure_url: "https://res.cloudinary.com/test-cloud/image/upload/v1/SkillBridge/ProfilePictures/pic.png",
                    public_id: "SkillBridge/ProfilePictures/pic"
                };
            };

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`)
                .attach("profilePicture", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), {
                    filename: "avatar.png",
                    contentType: "image/png"
                });

            assert.equal(res.status, 200);
            assert.equal(res.body.success, true);
            assert.equal(res.body.message, "Profile picture uploaded successfully");
            assert.equal(
                res.body.user.profilePicture.url,
                "https://res.cloudinary.com/test-cloud/image/upload/v1/SkillBridge/ProfilePictures/pic.png"
            );
            assert.equal(res.body.user.profilePicture.public_id, undefined);

            const dbUser = await User.findById(user._id);
            assert.equal(dbUser.profilePicture.public_id, "SkillBridge/ProfilePictures/pic");
        });

        it("Missing profile picture file returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`);

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Please upload a profile picture");
        });

        it("Invalid image MIME type returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`)
                .attach("profilePicture", Buffer.from("not an image"), {
                    filename: "avatar.gif",
                    contentType: "image/gif"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Only JPG, JPEG and PNG images are allowed!");
        });

        it("Oversized profile picture (> 5 MB) returns HTTP 400", async () => {
            const { token } = await createTestUser({ role: "student" });
            const oversizedImage = Buffer.alloc(5 * 1024 * 1024 + 1, 0xff);

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`)
                .attach("profilePicture", oversizedImage, {
                    filename: "huge.jpg",
                    contentType: "image/jpeg"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Uploaded file exceeds the maximum allowed size");
        });

        it("Spoofed PDF (invalid magic bytes with application/pdf MIME) returns HTTP 400 and skips Cloudinary", async () => {
            const { token } = await createTestUser({ role: "student" });
            let cloudinaryCalled = false;
            cloudinary.uploader.upload = async () => {
                cloudinaryCalled = true;
                return { secure_url: "https://example.com/fake.pdf", public_id: "fake" };
            };

            const res = await request(app)
                .put("/api/auth/upload-resume")
                .set("Authorization", `Bearer ${token}`)
                .attach("resume", Buffer.from("MZ-not-a-real-pdf"), {
                    filename: "spoofed.pdf",
                    contentType: "application/pdf"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(res.body.message, "Invalid PDF file content");
            assert.equal(cloudinaryCalled, false);
            assert.equal(fs.readdirSync(UPLOAD_DIR).length, 0);
        });

        it("Spoofed profile picture (invalid magic bytes with image/png MIME) returns HTTP 400 and skips Cloudinary", async () => {
            const { token } = await createTestUser({ role: "student" });
            let cloudinaryCalled = false;
            cloudinary.uploader.upload = async () => {
                cloudinaryCalled = true;
                return { secure_url: "https://example.com/fake.png", public_id: "fake" };
            };

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`)
                .attach("profilePicture", Buffer.from("not-a-png-header"), {
                    filename: "spoofed.png",
                    contentType: "image/png"
                });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.equal(
                res.body.message,
                "Invalid image file content. Only valid JPG, JPEG and PNG images are allowed!"
            );
            assert.equal(cloudinaryCalled, false);
            assert.equal(fs.readdirSync(UPLOAD_DIR).length, 0);
        });

        it("Valid JPEG magic bytes succeed on profile picture upload", async () => {
            const { token } = await createTestUser({ role: "student" });
            cloudinary.uploader.upload = async () => ({
                secure_url: "https://res.cloudinary.com/test-cloud/image/upload/v1/SkillBridge/ProfilePictures/pic.jpg",
                public_id: "SkillBridge/ProfilePictures/pic_jpg"
            });

            const res = await request(app)
                .put("/api/auth/upload-profile-picture")
                .set("Authorization", `Bearer ${token}`)
                .attach("profilePicture", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), {
                    filename: "avatar.jpg",
                    contentType: "image/jpeg"
                });

            assert.equal(res.status, 200);
            assert.equal(res.body.success, true);
            assert.equal(
                res.body.user.profilePicture.url,
                "https://res.cloudinary.com/test-cloud/image/upload/v1/SkillBridge/ProfilePictures/pic.jpg"
            );
        });
    });
});
