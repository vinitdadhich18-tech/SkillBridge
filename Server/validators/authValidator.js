const z = require("zod");

const optionalUrlSchema = (fieldName) =>
    z
        .string()
        .trim()
        .max(300, `${fieldName} URL cannot exceed 300 characters`)
        .refine(
            (val) => {
                if (val === "") return true;
                try {
                    const parsed = new URL(val);
                    return parsed.protocol === "http:" || parsed.protocol === "https:";
                } catch {
                    return false;
                }
            },
            { message: `Invalid ${fieldName} URL` }
        )
        .optional();

const signupSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must contain at least 3 characters")
        .max(100, "Name cannot exceed 100 characters"),

    email: z
        .string()
        .trim()
        .email("Invalid Email")
        .toLowerCase(),

    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),

    role: z
        .enum(["student", "recruiter"])
        .optional()
        .default("student"),

    recruiterCode: z
        .string()
        .trim()
        .optional()
});

const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Invalid email address")
        .toLowerCase(),

    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
});

const updateProfileSchema = z
    .object({
        bio: z
            .string()
            .trim()
            .max(500, "Bio cannot exceed 500 characters")
            .optional(),

        college: z
            .string()
            .trim()
            .max(150, "College name cannot exceed 150 characters")
            .optional(),

        branch: z
            .string()
            .trim()
            .max(100, "Branch cannot exceed 100 characters")
            .optional(),

        graduationYear: z
            .number()
            .int("Graduation year must be an integer")
            .min(1950, "Invalid graduation year")
            .max(2100, "Invalid graduation year")
            .optional(),

        github: optionalUrlSchema("GitHub"),
        linkedin: optionalUrlSchema("LinkedIn"),
        portfolio: optionalUrlSchema("Portfolio"),

        skills: z
            .array(
                z
                    .string()
                    .trim()
                    .min(1, "Skill cannot be empty")
                    .max(50, "Skill cannot exceed 50 characters")
            )
            .max(50, "Cannot exceed 50 skills")
            .optional()
    })
    .strict();

module.exports = {
    signupSchema,
    loginSchema,
    updateProfileSchema
};
