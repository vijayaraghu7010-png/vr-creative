const { ApiError } = require("../lib/api-error");

async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [, token] = authHeader.match(/^Bearer\s+(.+)$/i) || [];

    if (!token) {
      throw new ApiError(401, "UNAUTHORIZED", "Missing bearer token.");
    }

    const claims = await req.app.locals.verifyAccessToken(token);
    const { data: user, error } = await req.app.locals.supabase.admin
      .from("users")
      .select("id,email,role,created_at")
      .eq("id", claims.sub)
      .single();

    if (error || !user) {
      throw new ApiError(401, "UNAUTHORIZED", "Authenticated user profile was not found.");
    }

    req.auth = {
      token,
      claims,
      user
    };

    next();
  } catch (error) {
    next(error);
  }
}

function requireRole(role) {
  return function checkRole(req, _res, next) {
    if (!req.auth || !req.auth.user) {
      return next(new ApiError(401, "UNAUTHORIZED", "Authentication is required."));
    }

    if (req.auth.user.role !== role) {
      return next(new ApiError(403, "FORBIDDEN", "You do not have permission to perform this action."));
    }

    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole
};
