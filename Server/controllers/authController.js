const crypto = require("crypto");
const User = require("../models/User");
const {
    signupSchema,
    loginSchema,
    updateProfileSchema
} = require("../validators/authValidator");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");
const { validateFileSignature } = require("../utils/fileSignature");

const isValidRecruiterCode = (provided, expected) => {
    if (!provided || !expected) {
        return false;
    }
    const providedBuf = Buffer.from(provided, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (providedBuf.length !== expectedBuf.length) {
        return false;
    }
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

const signup = async (req, res) => {
    try {
        const validationResult = signupSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                success: false,
                message: validationResult.error.issues[0].message
            });
        }

        const { name, email, password, role, recruiterCode } = validationResult.data;

        if (role === "recruiter") {
            const configuredCode = process.env.RECRUITER_SIGNUP_CODE
                ? String(process.env.RECRUITER_SIGNUP_CODE).trim()
                : "";

            if (!configuredCode) {
                return res.status(403).json({
                    success: false,
                    message: "Recruiter registration is not configured"
                });
            }

            if (!recruiterCode) {
                return res.status(400).json({
                    success: false,
                    message: "Recruiter invitation code is required"
                });
            }

            if (!isValidRecruiterCode(recruiterCode, configuredCode)) {
                return res.status(403).json({
                    success: false,
                    message: "Invalid recruiter invitation code"
                });
            }
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role
        });

        const token = jwt.sign(
            {
                id: user._id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );

        res.status(201).json({
            success: true,
            message: "User created successfully!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

const login = async (req, res) => {
    try {
        const validationResult = loginSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                success: false,
                message: validationResult.error.issues[0].message
            });
        }

        const { email, password } = validationResult.data;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid Credentials"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid Credentials"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login Successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

const SAFE_USER_PROJECTION = "-password -resume.public_id -profilePicture.public_id";

const getProfile = async (req, res) => {
    try {

        const user = await User.findById(req.user.id).select(SAFE_USER_PROJECTION);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            user
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

const updateProfile = async (req, res) => {
    try {
        const validationResult = updateProfileSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                success: false,
                message: validationResult.error.issues[0].message
            });
        }

        const {
            bio,
            college,
            branch,
            graduationYear,
            github,
            linkedin,
            portfolio,
            skills
        } = validationResult.data;

        const allowedUpdates = {};
        if (bio !== undefined) allowedUpdates.bio = bio;
        if (college !== undefined) allowedUpdates.college = college;
        if (branch !== undefined) allowedUpdates.branch = branch;
        if (graduationYear !== undefined) allowedUpdates.graduationYear = graduationYear;
        if (github !== undefined) allowedUpdates.github = github;
        if (linkedin !== undefined) allowedUpdates.linkedin = linkedin;
        if (portfolio !== undefined) allowedUpdates.portfolio = portfolio;
        if (skills !== undefined) allowedUpdates.skills = skills;

        const userId = req.user.id;

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            allowedUpdates,
            {
                returnDocument: "after",
                runValidators: true
            }
        ).select(SAFE_USER_PROJECTION);

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: updatedUser
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

const safeUnlink = (filePath) => {
    if (!filePath) return;
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch {
        // Ignore cleanup errors so they never mask the primary error
    }
};

const replaceUserAsset = async ({
    req,
    res,
    fieldName,
    missingFileMessage,
    allowedSignatures,
    invalidSignatureMessage,
    cloudinaryUploadOptions,
    destroyOptions,
    successMessage
}) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: missingFileMessage
            });
        }

        const hasValidSignature = await validateFileSignature(
            req.file.path,
            allowedSignatures
        );

        if (!hasValidSignature) {
            safeUnlink(req.file.path);

            return res.status(400).json({
                success: false,
                message: invalidSignatureMessage
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            safeUnlink(req.file.path);

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const oldPublicId = user[fieldName] && user[fieldName].public_id
            ? user[fieldName].public_id
            : "";

        // 1. Upload new asset to Cloudinary before modifying DB or deleting old asset
        const result = await cloudinary.uploader.upload(
            req.file.path,
            cloudinaryUploadOptions
        );

        // 2. Clean up temporary local file
        safeUnlink(req.file.path);

        // 3. Persist new asset reference in MongoDB; rollback new Cloudinary asset on DB failure
        user[fieldName] = {
            url: result.secure_url,
            public_id: result.public_id
        };

        try {
            await user.save();
        } catch (dbError) {
            if (result && result.public_id) {
                try {
                    await cloudinary.uploader.destroy(result.public_id, destroyOptions);
                } catch (rollbackError) {
                    if (process.env.NODE_ENV !== "test") {
                        console.error(
                            "Failed to roll back uploaded Cloudinary asset:",
                            rollbackError.message
                        );
                    }
                }
            }
            throw dbError;
        }

        // 4. Destroy old Cloudinary asset only after DB update succeeds; never fail request if cleanup fails
        if (oldPublicId && oldPublicId !== result.public_id) {
            try {
                await cloudinary.uploader.destroy(oldPublicId, destroyOptions);
            } catch (cleanupError) {
                if (process.env.NODE_ENV !== "test") {
                    console.error(
                        "Failed to delete previous Cloudinary asset:",
                        cleanupError.message
                    );
                }
            }
        }

        const updatedUser = await User.findById(req.user.id)
            .select("-password -resume.public_id -profilePicture.public_id");

        return res.status(200).json({
            success: true,
            message: successMessage,
            user: updatedUser
        });

    } catch (error) {
        if (req.file) {
            safeUnlink(req.file.path);
        }

        if (process.env.NODE_ENV !== "test") {
            console.error(error);
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

const uploadResume = async (req, res) => {
    return replaceUserAsset({
        req,
        res,
        fieldName: "resume",
        missingFileMessage: "Please upload a PDF resume",
        allowedSignatures: ["pdf"],
        invalidSignatureMessage: "Invalid PDF file content",
        cloudinaryUploadOptions: {
            resource_type: "raw",
            folder: "SkillBridge/Resumes"
        },
        destroyOptions: {
            resource_type: "raw"
        },
        successMessage: "Resume uploaded successfully"
    });
};

const uploadProfilePicture = async (req, res) => {
    return replaceUserAsset({
        req,
        res,
        fieldName: "profilePicture",
        missingFileMessage: "Please upload a profile picture",
        allowedSignatures: ["png", "jpeg"],
        invalidSignatureMessage: "Invalid image file content. Only valid JPG, JPEG and PNG images are allowed!",
        cloudinaryUploadOptions: {
            folder: "SkillBridge/ProfilePictures"
        },
        destroyOptions: undefined,
        successMessage: "Profile picture uploaded successfully"
    });
};

module.exports = {
    signup,
    login,
    getProfile,
    updateProfile,
    uploadResume,
    uploadProfilePicture
};