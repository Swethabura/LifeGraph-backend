import { failed } from "../helpers/responseHelpers.js";

export const csrfProtection = (req, res, next) => {
  try {
    const csrfCookie = req.cookies.csrfToken;
    const csrfHeader = req.headers["x-csrf-token"];

    // 1. Token must exist
    if (!csrfCookie || !csrfHeader) {
      return failed(res, "CSRF token missing", {}, 403);
    }

    // 2. Token must match
    if (csrfCookie !== csrfHeader) {
      return failed(res, "Invalid CSRF token", {}, 403);
    }

    next();
  } catch (err) {
    console.error("CSRF middleware error:", err);
    return failed(res, "CSRF validation failed", {}, 500);
  }
};