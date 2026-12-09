const { z } = require("zod");

const positiveIntQueryParam = (name) =>
    z
        .string()
        .trim()
        .refine((val) => /^\d+$/.test(val) && parseInt(val, 10) >= 1, {
            message: `${name} must be a positive integer`
        })
        .transform((val) => parseInt(val, 10));

const paginationQuerySchema = z.object({
    page: positiveIntQueryParam("page").optional().default(1),
    limit: positiveIntQueryParam("limit").optional().default(10)
});

module.exports = {
    positiveIntQueryParam,
    paginationQuerySchema
};
