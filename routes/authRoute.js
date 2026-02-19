import express from "express";
import { loginUser, logoutAllDevices, logoutUser, refreshToken, registerUser, verifyOtp } from "../controllers/authController.js";
import { csrfProtection } from "../middleware/csrfmiddleware.js";
import { protect } from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/verify-otp", verifyOtp);
router.post("/login", loginUser);
router.post("/refresh-token", csrfProtection,  protect,refreshToken);
router.post("/logout", csrfProtection, protect, logoutUser);
router.post("/logout-all", csrfProtection, protect, logoutAllDevices);

export default router;