const User = require("../models/User");
const WalletLedger = require("../models/WalletLedger");

const REFERRAL_TYPES = [
  "REFERRAL_COMMISSION",
  "REFERRAL_DEPOSIT_COMMISSION",
  "REFERRAL_INVESTMENT_COMMISSION",
  "REFERRAL_DAILY_EARNING_COMMISSION",
];

const applyWalletTransaction = async ({
  userId,
  amount,
  direction,
  type,
  note = "",
  referenceId = null,
  referenceModel = null,
}) => {
  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const before = Number(user.walletBalance || 0);
  const delta = direction === "CREDIT" ? numericAmount : -numericAmount;
  const after = Number((before + delta).toFixed(2));

  if (after < 0) {
    throw new Error("Insufficient wallet balance");
  }

  user.walletBalance = after;

  if (type === "INVESTMENT" && direction === "DEBIT") {
    user.totalInvested = Number((user.totalInvested + numericAmount).toFixed(2));
  }

  if (
    ["PROFIT", "CAPITAL_RETURN", ...REFERRAL_TYPES].includes(type) &&
    direction === "CREDIT"
  ) {
    user.totalEarnings = Number((user.totalEarnings + numericAmount).toFixed(2));
  }

  if (REFERRAL_TYPES.includes(type) && direction === "CREDIT") {
    user.totalReferralEarning = Number((user.totalReferralEarning + numericAmount).toFixed(2));
  }

  await user.save();

  await WalletLedger.create({
    user: userId,
    type,
    direction,
    amount: numericAmount,
    balanceBefore: before,
    balanceAfter: after,
    note,
    referenceId,
    referenceModel,
  });

  return user;
};

module.exports = { applyWalletTransaction };