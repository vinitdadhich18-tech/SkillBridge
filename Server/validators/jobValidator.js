const { z } = require("zod");

const createJobSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Job title must be at least 3 characters"),

    company: z
        .string()
        .trim()
        .min(2, "Company name is required"),

    location: z
        .string()
        .trim()
        .min(2, "Location is required"),

    jobType: z.enum(
        ["Full-Time", "Part-Time", "Internship", "Contract", "Remote"],
        {
            errorMap: () => ({ message: "Invalid job type" })
        }
    ),

    salary: z
        .string()
        .trim()
        .min(1, "Salary is required"),

    description: z
        .string()
        .trim()
        .min(20, "Description must be at least 20 characters"),

    requirements: z
        .array(z.string().trim())
        .optional(),

    skillsRequired: z
        .array(z.string().trim())
        .optional(),

    experienceLevel: z.enum(
        ["Fresher", "0-1 Years", "1-3 Years", "3+ Years"],
        {
            errorMap: () => ({ message: "Invalid experience level" })
        }
    ),

    deadline: z.string().datetime("Invalid deadline date")
});

const updateJobSchema = createJobSchema.partial();

const positiveIntQueryParam = (name) =>
    z
        .string()
        .trim()
        .refine((val) => /^\d+$/.test(val) && parseInt(val, 10) >= 1, {
            message: `${name} must be a positive integer`
        })
        .transform((val) => parseInt(val, 10));

const jobQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .max(100, "Search query cannot exceed 100 characters")
        .optional(),
    location: z
        .string()
        .trim()
        .max(100, "Location filter cannot exceed 100 characters")
        .optional(),
    jobType: z
        .enum(["Full-Time", "Part-Time", "Internship", "Contract", "Remote"])
        .optional(),
    experienceLevel: z
        .enum(["Fresher", "0-1 Years", "1-3 Years", "3+ Years"])
        .optional(),
    page: positiveIntQueryParam("page").optional().default(1),
    limit: positiveIntQueryParam("limit").optional().default(10)
});

module.exports = {
    createJobSchema,
    updateJobSchema,
    jobQuerySchema
};