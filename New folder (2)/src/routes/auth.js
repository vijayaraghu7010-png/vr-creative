const express = require("express");

const { asyncHandler } = require("../middleware/async-handler");
const { requireAuth } = require("../middleware/auth");
const { ApiError } = require("../lib/api-error");
const { loginSchema, signupSchema } = require("../validation/auth");

const authRouter = express.Router();

authRouter.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const body = signupSchema.parse(req.body);
    const supabase = req.app.locals.supabase.createAnonClient();
    const { APP_URL } = req.app.locals.env;

    const { data, error } = await supabase.auth.signUp({
      email: body.email,
      password: body.password,
      options: {
        emailRedirectTo: `${APP_URL.replace(/\/$/, "")}/auth-callback.html`,
        data: {
          display_name: body.displayName
        }
      }
    });

    if (error) {
      throw new ApiError(400, "SIGNUP_FAILED", error.message);
    }

    res.status(201).json({
      message: data.session ? "Signup completed." : "Signup successful. Check your email to verify the account.",
      session: data.session,
      user: data.user
        ? {
            id: data.user.id,
            email: data.user.email
          }
        : null
    });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const supabase = req.app.locals.supabase.createAnonClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: body.email,
      password: body.password
    });

    if (error || !data.session || !data.user) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const { data: profile, error: profileError } = await req.app.locals.supabase.admin
      .from("users")
      .select("id,email,role,created_at")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      throw new ApiError(401, "PROFILE_NOT_FOUND", "User profile could not be loaded.");
    }

    if (body.portal === "admin" && profile.role !== "admin") {
      throw new ApiError(403, "ADMIN_ONLY", "This portal is only available to admin users.");
    }

    res.json({
      session: data.session,
      user: profile
    });
  })
);

authRouter.get(
  "/google/start",
  asyncHandler(async (req, res) => {
    const portal = req.query.portal === "admin" ? "admin" : "user";
    const supabase = req.app.locals.supabase.createAnonClient();
    const { APP_URL } = req.app.locals.env;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${APP_URL.replace(/\/$/, "")}/auth-callback.html?portal=${portal}`
      }
    });

    if (error || !data.url) {
      throw new ApiError(400, "GOOGLE_AUTH_FAILED", error ? error.message : "Google sign-in URL could not be created.");
    }

    return res.redirect(data.url);
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      user: req.auth.user
    });
  })
);

authRouter.post(
  "/logout",
  asyncHandler(async (_req, res) => {
    res.json({
      message: "Logged out."
    });
  })
);

module.exports = {
  authRouter
};
