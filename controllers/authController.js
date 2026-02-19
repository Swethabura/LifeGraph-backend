import { failed, success } from "../helpers/responseHelpers.js";
import User from "../models/userModal.js";
import {
  loginUserService,
  logoutService,
  refreshTokenService,
  registerUserService,
  verifyOTPService,
} from "../services/authServices.js";
import { generateCsrfToken } from "../utils/csrf.js";


export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return failed(res, "All fields required", {}, 400);
    }

    const response = await registerUserService({ name, email, password });

    return success(res, "Response was sent successfully!!", { response });
  } catch (err) {
    console.error("Register error:", err);
    return failed(res, "Internal server error", { err }, 500);
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { email, otp, device } = req.body;

    if (!email || !otp) {
      return failed(res, "Email and OTP required", {}, 400);
    }

    const result = await verifyOTPService({ email, otp, device, ip: req.ip, userAgent: req.headers["user-agent"] });

    // set refresh cookie
    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: false, // true in production (https)
      sameSite: "strict",
    });

    const csrfToken = generateCsrfToken();

    res.cookie("csrfToken", csrfToken, {
      httpOnly: false,
      secure: false,
      sameSite: "strict",
    });

    return success(res, "Registration successful", {
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    console.log(err);
    return failed(res, "Internal server error", err.message, 500);
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password, device } = req.body;

    if (!email || !password) {
      return failed(res, "Email & password required");
    }

    const ip = req.ip;

    const result = await loginUserService({
      email,
      password,
      device,
      ip,
    });

    const csrfToken = generateCsrfToken();

    res.cookie("csrfToken", csrfToken, {
      httpOnly: false, // frontend must read it
      secure: true,
      sameSite: "strict",
    });

    // set refresh cookie
    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
    });

    return success(res, "Login successful", {
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    console.log(err);
    return failed(res, "Server error", err.message, 500);
  }
};

export const refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    const csrfHeader = req.headers["x-csrf-token"];
    const csrfCookie = req.cookies.csrfToken;

    if (!csrfHeader || csrfHeader !== csrfCookie) {
      return failed(res, "Invalid CSRF token", {}, 403);
    }

    const result = await refreshTokenService(token);

    const newCsrfToken = generateCsrfToken();

    // set rotated cookie
    res.cookie("refreshToken", result.newRefreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
    });

    res.cookie("csrfToken", newCsrfToken, {
      httpOnly: false,
      secure: false,
      sameSite: "strict",
    });

    return success(res, "Token refreshed", {
      accessToken: result.newAccessToken,
    });
  } catch (err) {
    console.log(err);
    return failed(res, "Internal server error", err.message, 500);
  }
};

export const logoutUser = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    await logoutService(token);

    res.clearCookie("refreshToken");

    return success(res, "Logged out from the device successfully", {});
  } catch (err) {
    console.log(err);
    return failed(res, "Internal server error", err.message, 500);
  }
};

export const logoutAllDevices = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    await logoutAllService(token);

    res.clearCookie("refreshToken");

    return success(res, "Logged out from all devices", {});
  } catch (err) {
    console.log(err);
    return failed(res, "Internal server error", err.message, 500);
  }
};
