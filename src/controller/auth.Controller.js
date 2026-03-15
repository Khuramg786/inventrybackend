const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { created, ok } = require("../utils/apiResponse");
const { updateReferralCountsOnRegistration } = require("../services/referral.service");
const sendEmail = require("../controller/email");
const crypto = require("crypto");


const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = "user", referralCode } = req.body;

  const normalizedEmail = email.toLowerCase().trim();

  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) throw new AppError("Email already registered", 409);

  let referredBy = null;

  if (referralCode) {
    const referrer = await User.findOne({ referralCode: referralCode.trim() });
    if (!referrer) throw new AppError("Invalid referral code", 400);
    referredBy = referrer._id;
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone,
    password,
    role,
    referredBy,
  });

  user.referralCode = `INV-${String(user._id).slice(-6).toUpperCase()}`;
  await user.save();

  if (referredBy) {
    await updateReferralCountsOnRegistration(user._id);
  }

  return created(res, "Registered successfully", {
    token: signToken(user._id),
    user,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  if (!user) throw new AppError("Invalid credentials", 401);
  if (user.isBlocked) throw new AppError("Account is blocked", 403);

  const match = await user.comparePassword(password);
  if (!match) throw new AppError("Invalid credentials", 401);

  user.lastLoginAt = new Date();
  await user.save();

  return ok(res, "Login successful", {
    token: signToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      walletBalance: user.walletBalance,
      referralCode: user.referralCode,
      directReferralsCount: user.directReferralsCount,
      teamCount: user.teamCount,
      totalReferralEarning: user.totalReferralEarning,
    },
  });
  
});

const me = asyncHandler(async (req, res) =>
  ok(res, "Profile fetched", { user: req.user })
);


const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// POST /auth/forgot-password/send-otp
const sendForgotPasswordOtp = async (req, res) => {
  try {
    console.log("=== sendForgotPasswordOtp hit ===");
    console.log("BODY:", req.body);

    const { email } = req.body;

    if (!email || !email.trim()) {
      console.log("Email missing");
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    console.log("USER FOUND:", !!user);

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If this email exists, an OTP has been sent.",
      });
    }

    const otp = generateOtp();
    console.log("OTP GENERATED:", otp);

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");
    console.log("OTP HASHED");

    user.resetOtp = hashedOtp;
    user.resetOtpExpire = new Date(Date.now() + 10 * 60 * 1000);
    user.resetOtpVerified = false;

    console.log("Saving user...");
    await user.save();
    console.log("User saved successfully");

    // const subject = "Investa Password Reset OTP";
    // const text = `Your OTP for Investa password reset is ${otp}. This OTP will expire in 10 minutes. If you did not request this, please ignore this email.`;

    // const html = `
    //   <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0f172a; color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid rgba(14,165,233,.25);">
    //     <div style="padding: 24px; background: linear-gradient(90deg, #ce9f2a 0%, #0FD9CD 100%); color: #fff; text-align: center;">
    //       <h2 style="margin: 0;">Investa</h2>
    //     </div>

    //     <div style="padding: 28px;">
    //       <h3 style="margin-top: 0; color: #fff;">Password Reset Request</h3>
    //       <p style="color: #cbd5e1; line-height: 1.7;">
    //         We received a request to reset your password.
    //       </p>
    //       <p style="color: #cbd5e1; line-height: 1.7;">
    //         <strong>Your OTP for Investa password reset is:</strong>
    //       </p>

    //       <div style="margin: 24px 0; text-align: center;">
    //         <div style="display: inline-block; padding: 16px 28px; font-size: 30px; font-weight: 700; letter-spacing: 8px; border-radius: 14px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); color: #0FD9CD;">
    //           ${otp}
    //         </div>
    //       </div>

    //       <p style="color: #cbd5e1; line-height: 1.7;">
    //         This OTP will expire in <strong>10 minutes</strong>.
    //       </p>

    //       <p style="color: #94a3b8; line-height: 1.7; margin-top: 24px;">
    //         If you did not request this, you can safely ignore this email.
    //       </p>
    //     </div>
    //   </div>
    // `;

    console.log("Sending email...");
    await sendEmail.forgotpass({ email: email , otp: otp });
    console.log("Email sent successfully");


    return res.status(200).json({
      success: true,
      message: "OTP sent successfully to your email.",
    });
  } catch (error) {
    console.error("sendForgotPasswordOtp error FULL:", error);
    console.error("sendForgotPasswordOtp error MESSAGE:", error.message);
    console.error("sendForgotPasswordOtp error STACK:", error.stack);

    return res.status(500).json({
      success: false,
      message: "Failed to send OTP",
      error: error.message,
    });
  }
};

// POST /auth/forgot-password/verify-otp
const verifyForgotPasswordOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.resetOtp || !user.resetOtpExpire) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    if (user.resetOtpExpire.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired",
      });
    }

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    if (hashedOtp !== user.resetOtp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    user.resetOtpVerified = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("verifyForgotPasswordOtp error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to verify OTP",
    });
  }
};

// POST /auth/forgot-password/reset
const resetPasswordWithOtp = async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;

    if (!email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, password and confirmPassword are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid request",
      });
    }

    if (!user.resetOtpVerified) {
      return res.status(400).json({
        success: false,
        message: "Please verify OTP first",
      });
    }

    user.password = password;
    user.resetOtp = null;
    user.resetOtpExpire = null;
    user.resetOtpVerified = false;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("resetPasswordWithOtp error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reset password",
    });
  }
};




module.exports = { register, login, me ,sendForgotPasswordOtp, verifyForgotPasswordOtp, resetPasswordWithOtp,};