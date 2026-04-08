const { z } = require("zod");

const signupSchema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
  displayName: z.string().trim().min(2).max(80)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  portal: z.enum(["user", "admin"])
});

module.exports = {
  signupSchema,
  loginSchema
};
