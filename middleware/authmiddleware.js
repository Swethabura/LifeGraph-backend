import { failed } from "../helpers/responseHelpers.js";
import User from "../models/userModal.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { getTempData } from "../utils/redisStore.js";

// Protect private routes
export const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return failed(res, "Not authorized. Login Required!", {}, 401);
    }

    // verify JWT
    const decoded = verifyAccessToken(token);
    if (!decoded) {
      return failed(res, "Invalid or expired token", {}, 401);
    }

    const { userId, deviceId } = decoded;

    // verify session exists in Redis
    const sessionKey = `session:${userId}:${deviceId}`;
    const session = await getTempData(sessionKey);

    if (!session) {
      return failed(res, "Session expired. Please login again.", {}, 401);
    }

    // attach minimal identity (FAST)
    req.user = {
      userId,
      deviceId,
    };

    next();
  } catch (err) {
    console.log(err);
    return failed(res, "Authentication failed", { error: err.message }, 401);
  }
};

export const attachUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");

    if (!user) {
      return failed(res, "User not found", {}, 404);
    };

    req.userDetails = user;

    next();
  } catch (err) {
    console.log(err);
    return failed(res, "User fetch failed", {}, 500);
  }
};

export const authorise = async(...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.userDetails.role)) {
      return failed(res, "Forbidden", {}, 403);
    }
    next();
    }
}