const Deposit = require("../models/Deposit");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { created, ok } = require("../utils/apiResponse");
const { applyWalletTransaction } = require("../services/wallet.service");
const { createNotification } = require("../services/notification.service");
const { distributeReferralCommission } = require("../services/referral.service");

const createDeposit = asyncHandler(async (req, res) => {
  const {
    amountUSD,
    paymentMethodId,
    transactionId,
    screenshot,
    screenshotFileId,
  } = req.body;

  if (!amountUSD || Number(amountUSD) < 1) {
    throw new AppError("Valid amount is required", 400);
  }

  if (!paymentMethodId) {
    throw new AppError("Payment method is required", 400);
  }

  if (!transactionId || !transactionId.trim()) {
    throw new AppError("Transaction ID is required", 400);
  }

  if (!screenshot || !screenshot.trim()) {
    throw new AppError("Deposit screenshot is required", 400);
  }

  const deposit = await Deposit.create({
    user: req.user._id,
    amountUSD: Number(amountUSD),
    paymentMethodId,
    transactionId: transactionId.trim(),
    screenshot: screenshot.trim(),
    screenshotFileId: screenshotFileId?.trim() || "",
  });

  return created(res, "Deposit request submitted", { deposit });
});

const myDeposits = asyncHandler(async (req, res) => {
  const deposits = await Deposit.find({ user: req.user._id })
    .populate("paymentMethodId", "name")
    .sort({ createdAt: -1 });
  return ok(res, "Deposit history fetched", { deposits });
});

const pendingDeposits = asyncHandler(async (req, res) =>
  ok(res, "Pending deposits fetched", {
    deposits: await Deposit.find({ status: "PENDING" })
      .populate("user", "name email")
      .populate("paymentMethodId", "name"),
  }),
);

const reviewDeposit = asyncHandler(async (req, res) => {
  const deposit = await Deposit.findById(req.params.id);
  if (!deposit) throw new AppError("Deposit not found", 404);
  if (deposit.status !== "PENDING")
    throw new AppError("Deposit already reviewed", 400);

  const { action, reviewNote = "" } = req.body;
  deposit.status = action === "APPROVE" ? "APPROVED" : "REJECTED";
  deposit.reviewNote = reviewNote;
  deposit.reviewedBy = req.user._id;
  deposit.reviewedAt = new Date();
  await deposit.save();

  if (action === "APPROVE") {
    await applyWalletTransaction({
      userId: deposit.user,
      amount: deposit.amountUSD,
      direction: "CREDIT",
      type: "DEPOSIT",
      note: "Deposit approved",
      referenceId: deposit._id,
      referenceModel: "Deposit",
    });

     await distributeReferralCommission({
      sourceUserId: deposit.user,
      commissionType: "DEPOSIT",
      baseAmount: deposit.amountUSD,
      referenceId: deposit._id,
      referenceModel: "Deposit",
      note: "Referral deposit commission",
      applyWalletTransaction,
    });
  }

  await createNotification({
    user: deposit.user,
    type: "DEPOSIT",
    title: `Deposit ${deposit.status}`,
    message:
      action === "APPROVE"
        ? `Your deposit of $${deposit.amountUSD} was approved.`
        : `Your deposit was rejected.`,
    meta: { depositId: deposit._id, reviewNote },
  });

  return ok(res, `Deposit ${deposit.status.toLowerCase()}`, { deposit });
});

const allDeposits = asyncHandler(async (req, res) => {
  const deposits = await Deposit.find({})
    .populate("user", "name email")
    .populate("paymentMethodId", "name")
    .sort({ createdAt: -1 });

  return ok(res, "All deposits fetched", { deposits });
});

module.exports = {
  createDeposit,
  myDeposits,
  pendingDeposits,
  reviewDeposit,
  allDeposits,
};
