import bcrypt from "bcrypt";
import { generateOTP, OTP_TTL } from "../utils/otp.js";
import { delTempData, getTempData, setTempData } from "../utils/redisStore.js";
import { sendMail } from "../utils/email.js";
import User from "../models/userModal.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

export const registerUserService = async ({ name, email, password }) => {
  // hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // store temp registration in redis
  await setTempData(
    `auth:register:${email}`,
    { name, email, password: hashedPassword },
    600, // 10 mins
  );

  // generate OTP
  const otp = generateOTP();

  // store otp
  await setTempData(`auth:otp:${email}`, { otp }, OTP_TTL);

  // send email
  await sendMail({
    to: email,
    subject: "Your OTP for Chat App Registration",
    html: `<h3>Your OTP is ${otp}</h3><p>Expires in 5 minutes</p>`,
  });

  return { message: "OTP sent to email" };
};

// VERIFY OTP SERVICEVERIFY OTP SERVICE
export const verifyOTPService = async ({
  email,
  otp,
  device,
  ip,
  userAgent,
}) => {
  // check otp attempts
  const emailAttemptsKey = `otp_attempt_email:${email}`;
  const ipAttemptsKey = `otp_attempt_ip:${ip}`;

  const emailAttempts = await getTempData(emailAttemptsKey);
  const ipAttempts = await getTempData(ipAttemptsKey);

  if ((emailAttempts && emailAttempts.count >= 5) || (ipAttempts && ipAttempts.count >= 10)) {
  throw new Error("Too many OTP attempts. Try again later.");
}

  // get stored otp
  const storedOtpData = await getTempData(`auth:otp:${email}`);
  if (!storedOtpData) {
    throw new Error("OTP expired");
  }
  //    compare otp
 if (storedOtpData.otp !== otp) {
  await setTempData(emailAttemptsKey, { count: (emailAttempts?.count || 0) + 1 }, 600);
  await setTempData(ipAttemptsKey, { count: (ipAttempts?.count || 0) + 1 }, 600);

  throw new Error("Invalid OTP");
}

  // get registration temp data
  const registerData = await getTempData(`auth:register:${email}`);
  if (!registerData) {
    throw new Error("Registration expired. Try again.");
  }

  //   create user in mongo
  const user = await User.create(registerData);

  //   create device session
  const deviceId = Date.now().toString();

  const refreshToken = generateRefreshToken({
    userId: user?._id,
    deviceId,
  });

  await setTempData(
    `session:${user._id}:${deviceId}`,
    {
      refreshToken,
      device,
      ip,
      userAgent,
    },
    60 * 60 * 24 * 7,
  );

  // access token
  const accessToken = generateAccessToken({
    userId: user._id,
    deviceId,
  });

  // 8) cleanup redis
  await delTempData(`auth:register:${email}`);
  await delTempData(emailAttemptsKey);
await delTempData(ipAttemptsKey);

  return { user, accessToken, refreshToken };
};

export const loginUserService = async ({ email, password, device, ip }) => {
  // rate limit key
  const rateKey = `rate:login:${ip}`;
  const rateData = await getTempData(rateKey);

  if (rateData && rateData.count >= 5) {
    throw new Error("Too many login attempts. Try later.");
  }

  // find user
  const user = await User.findOne({ email });
  if (!user) {
    await setTempData(rateKey, { count: (rateData?.count || 0) + 1 }, 60);
    throw new Error("Invalid credentials");
  }

  // compare password
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    await setTempData(rateKey, { count: (rateData?.count || 0) + 1 }, 60);
    throw new Error("Invalid credentials");
  }

  // new device session
  const deviceId = Date.now().toString();

  const refreshToken = generateRefreshToken({
    userId: user._id,
    deviceId,
  });

  // store session in redis
  await setTempData(
    `session:${user._id}:${deviceId}`,
    { refreshToken, device },
    60 * 60 * 24 * 7,
  );

  // access token
  const accessToken = generateAccessToken({
    userId: user._id,
    deviceId,
  });

  // update last seen
  user.lastSeen = new Date();
  await user.save();

  return { user, accessToken, refreshToken };
};

export const refreshTokenService = async (refreshToken) => {
  if (!refreshToken) {
    throw new Error("No refresh token provided");
  }

  // 1) verify refresh jwt
  const decoded = await verifyRefreshToken(refreshToken);
  if (!decoded) {
    throw new Error("Invalid refresh token");
  }

  const { userId, deviceId } = decoded;

  // 2) check redis session
  const sessionKey = `session:${userId}:${deviceId}`;
  const sessionData = await getTempData(sessionKey);

  if (!sessionData) {
    throw new Error("Session expired");
  }

  // 3) ensure stored token matches
  if (sessionData.refreshToken !== refreshToken) {
    throw new Error("Token mismatch");
  }

  // 4) rotate refresh token
  const newRefreshToken = generateRefreshToken({ userId, deviceId });

  await setTempData(
    sessionKey,
    { refreshToken: newRefreshToken, device: sessionData.device },
    60 * 60 * 24 * 7,
  );

  // 5) new access token
  const newAccessToken = generateAccessToken({ userId, deviceId });

  return { newAccessToken, newRefreshToken };
};

// LOGOUT SINGLE DEVICE

export const logoutService = async (refreshToken) => {
  if (!refreshToken) {
    throw new Error("No refresh token");
  }

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    throw new Error("Invalid token");
  }

  const { userId, deviceId } = decoded;

  await delTempData(`session:${userId}:${deviceId}`);

  return { message: "Logged out successfully" };
};

// LOGOUT ALL DEVICES
export const logoutAllService = async (refreshToken) => {
  if (!refreshToken) {
    throw new Error("No refresh token");
  }

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    throw new Error("Invalid token");
  }

  const { userId } = decoded;

  // find all session keys
  const keys = await redisClient.keys(`session:${userId}:*`);

  if (keys.length) {
    await redisClient.del(keys);
  }

  return { message: "Logged out from all devices" };
};
