import { verifyFirebaseToken } from "../config/firebase.js";
import User from "../models/userModal.js";
import { generateCsrfToken } from "../utils/csrf.js";
import generateRefreshToken, { generateAccessToken } from "../utils/jwt.js";
import {setTempData} from "../utils/redisStore.js";
import crypto from "crypto";

export const googleAuthService = async ({ idToken, device, ip, userAgent }) => {
  // verify firebase token
  const decoded = await verifyFirebaseToken(idToken);

  const { email, name, picture, uid } = decoded;

  if (!email) throw new Error("Google account email missing");
  // find user
  let user = await User.findOne({ email });

  // create user if not exists
  if (!user) {
    user = await User.create({
      name,
      email,
      googleId: uid,
      avatar: picture,
      isVerified: true,
    });
  }

  // create device session
  const deviceId = Date.now().toString();

  const refreshToken = generateRefreshToken({
    userId: user._id,
    deviceId,
  });

    await setTempData(
    `session:${user._id}:${deviceId}`,
    { refreshToken, device, ip, userAgent },
    60 * 60 * 24 * 7
  );

  // access token
  const accessToken = generateAccessToken({
    userId: user._id,
    deviceId,
  });

  // csrf token
   const csrfToken = generateCsrfToken();

    return {
    user,
    accessToken,
    refreshToken,
    csrfToken,
  };
};
