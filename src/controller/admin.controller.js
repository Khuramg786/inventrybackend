const User = require("../models/User");
const Deposit = require("../models/Deposit");
const Withdrawal = require("../models/Withdrawal");
const WalletLedger = require("../models/WalletLedger");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/apiResponse");
const { applyWalletTransaction } = require("../services/wallet.service");

const getDashboard = asyncHandler(async (req, res) => {
  const [users, pendingDeposits, pendingWithdrawals, depositSum, withdrawSum, recentLedger] = await Promise.all([
    User.countDocuments({ role: "user" }),
    Deposit.countDocuments({ status: "PENDING" }),
    Withdrawal.countDocuments({ status: "PENDING" }),
    Deposit.aggregate([{ $match: { status: "APPROVED" } }, { $group: { _id: null, total: { $sum: "$amountUSD" } } }]),
    Withdrawal.aggregate([{ $match: { status: "PAID" } }, { $group: { _id: null, total: { $sum: "$amountUSD" } } }]),
    WalletLedger.find().sort({ createdAt: -1 }).limit(10).populate("user", "name email"),
  ]);

  return ok(res, "Admin dashboard fetched", {
    stats: {
      totalUsers: users,
      pendingDeposits,
      pendingWithdrawals,
      approvedDepositsAmount: depositSum[0]?.total || 0,
      paidWithdrawalsAmount: withdrawSum[0]?.total || 0,
    },
    recentTransactions: recentLedger,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "user" }).select("name email phone walletBalance totalInvested totalEarnings totalReferralEarning isBlocked createdAt");
  return ok(res, "Users fetched", { users });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  user.isBlocked = Boolean(req.body.isBlocked);
  await user.save();
  return ok(res, "User status updated", { user });
});

const adjustUserWallet = asyncHandler(async (req, res) => {
  const { amount, action, note = "Admin adjustment" } = req.body;
  const num = Number(amount);
  if (!num || num <= 0) throw new AppError("amount must be > 0", 400);
  if (!["CREDIT", "DEBIT"].includes(action)) throw new AppError("action must be CREDIT or DEBIT", 400);

  await applyWalletTransaction({
    userId: req.params.id,
    amount: num,
    direction: action,
    type: "ADJUSTMENT",
    note,
  });

  const user = await User.findById(req.params.id).select("name email walletBalance");
  return ok(res, "Wallet adjusted", { user });
});



// ====khuram create the user -====
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, walletBalance = 0, totalInvested = 0, totalEarnings = 0, totalReferralEarning = 0, isBlocked = false } = req.body;

  if (!name || !email || !password || !phone) {
    throw new AppError("Name, email, password, and phone are required", 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("User with this email already exists", 400);
  }

  const user = await User.create({ name, email, password, phone, role, walletBalance, totalInvested, totalEarnings, totalReferralEarning, isBlocked });

  return ok(res, "User created successfully", { user });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  await user.remove();
  console.log("Deleted User:", user); // Console میں show
  return ok(res, "User deleted successfully", { user });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) throw new AppError("User not found", 404);
  console.log("Fetched User:", user); // Console میں show
  return ok(res, "User fetched successfully", { user });
});

const updateUser = asyncHandler(async (req, res) => {
  const { name, email, phone } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  
  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone;
  
  await user.save();
  return ok(res, "User updated successfully", { user });
});

module.exports = { getDashboard, listUsers, updateUserStatus, adjustUserWallet, createUser, deleteUser, getUserById, updateUser };
