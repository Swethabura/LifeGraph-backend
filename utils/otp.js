import crypto from "crypto";

/**
 * Generate numeric OTP
 * default: 6 digits
 */
export const generateOTP = (length = 6) => {
    const digits = "0123456789";
    let otp = "";

    for(let i = 0; i <= length ; i++){
        otp += digits[crypto.randomInt(0, digits.length)];
    }

    return otp;
};

// OTP expiry time (seconds)
export const OTP_TTL = 300; // 5 minutes