const Withdrawal = require("../models/Withdrawal");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { created, ok } = require("../utils/apiResponse");
const { createNotification } = require("../services/notification.service");
const { applyWalletTransaction } = require("../services/wallet.service");

const createWithdrawal = asyncHandler(async (req, res) => {
  const amountUSD = Number(req.body.amountUSD);

  if (!amountUSD || amountUSD < 10) {
    throw new AppError("Minimum withdrawal amount is $10", 400);
  }

  if (req.user.walletBalance < amountUSD) {
    throw new AppError("Insufficient withdrawable balance", 400);
  }

  if (!req.body.withdrawAddress || !req.body.withdrawAddress.trim()) {
    throw new AppError("Withdraw address is required", 400);
  }

  if (!req.body.paymentMethodId) {
    throw new AppError("Payment method is required", 400);
  }

  const withdrawal = await Withdrawal.create({
    user: req.user._id,
    amountUSD,
    withdrawAddress: req.body.withdrawAddress.trim(),
    paymentMethodId: req.body.paymentMethodId,
  });

  await createNotification({
    user: req.user._id,
    type: "WITHDRAWAL",
    title: "Withdrawal Requested",
    message: `Your withdrawal of $${amountUSD} is pending review.`,
    meta: { withdrawalId: withdrawal._id },
  });

  return created(res, "Withdrawal request submitted", { withdrawal });
});

const myWithdrawals = asyncHandler(async (req, res) =>
  ok(res, "Withdrawal history fetched", {
    withdrawals: await Withdrawal.find({ user: req.user._id })
      .populate("paymentMethodId", "name")
      .sort({ createdAt: -1 }),
  })
);

const pendingWithdrawals = asyncHandler(async (req, res) =>
  ok(res, "Pending withdrawals fetched", {
    withdrawals: await Withdrawal.find({ status: "PENDING" })
      .populate("user", "name email walletBalance")
      .populate("paymentMethodId", "name"),
  })
);

const allWithdrawals = asyncHandler(async (req, res) =>
  ok(res, "All withdrawals fetched", {
    withdrawals: await Withdrawal.find({})
      .populate("user", "name email walletBalance")
      .populate("paymentMethodId", "name")
      .sort({ createdAt: -1 }),
  })
);

const reviewWithdrawal = asyncHandler(async (req, res) => {
  const withdrawal = await Withdrawal.findById(req.params.id).populate("user");
  if (!withdrawal) throw new AppError("Withdrawal not found", 404);
  if (withdrawal.status !== "PENDING") throw new AppError("Withdrawal already reviewed", 400);

  const { action, txHash = "", denyReason = "" } = req.body;

  if (action === "APPROVE") {
    if (withdrawal.user.walletBalance < withdrawal.amountUSD) {
      throw new AppError("User has insufficient balance for this withdrawal", 400);
    }

    await applyWalletTransaction({
      userId: withdrawal.user._id,
      amount: withdrawal.amountUSD,
      direction: "DEBIT",
      type: "WITHDRAWAL",
      note: "Withdrawal approved",
      referenceId: withdrawal._id,
      referenceModel: "Withdrawal",
    });

    withdrawal.status = "PAID";
    withdrawal.txHash = txHash;
  } else {
    withdrawal.status = "DENIED";
    withdrawal.denyReason = denyReason;
  }

  withdrawal.reviewedBy = req.user._id;
  withdrawal.reviewedAt = new Date();
  await withdrawal.save();

  await createNotification({
    user: withdrawal.user._id,
    type: "WITHDRAWAL",
    title: `Withdrawal ${withdrawal.status}`,
    message:
      action === "APPROVE"
        ? "Your withdrawal has been approved and marked paid."
        : "Your withdrawal was denied.",
    meta: { withdrawalId: withdrawal._id, txHash, denyReason },
  });

  await withdrawal.populate("paymentMethodId", "name");

  return ok(res, `Withdrawal ${withdrawal.status.toLowerCase()}`, { withdrawal });
});

module.exports = {
  createWithdrawal,
  myWithdrawals,
  pendingWithdrawals,
  allWithdrawals,
  reviewWithdrawal,
};