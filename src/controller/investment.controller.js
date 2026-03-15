const Investment = require("../models/Investment");
const InvestmentPlan = require("../models/Investmentplan");
const InvestmentProfit = require("../models/InvestmentProfit");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { created, ok } = require("../utils/apiResponse");
const { applyWalletTransaction } = require("../services/wallet.service");
const { distributeReferralCommission } = require("../services/referral.service");

const createInvestment = asyncHandler(async (req, res) => {
  const { planId, amount } = req.body;

  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw new AppError("Valid investment amount is required", 400);
  }

  const plan = await InvestmentPlan.findById(planId);
  if (!plan || !plan.active) {
    throw new AppError("Plan is not available", 400);
  }

  if (numericAmount < Number(plan.min) || numericAmount > Number(plan.max)) {
    throw new AppError("Amount outside plan limits", 400);
  }

  if (!req.user || !req.user._id) {
    throw new AppError("User not found", 404);
  }

  if (Number(req.user.walletBalance) < numericAmount) {
    throw new AppError("Insufficient wallet balance", 400);
  }

  const startAt = new Date();
  const endAt = new Date(startAt.getTime() + Number(plan.duration) * 86400000);
  const dailyProfit = Number(
    ((numericAmount * Number(plan.dailyProfit)) / 100).toFixed(2)
  );

  const investment = await Investment.create({
    user: req.user._id,
    plan: plan._id,
    amount: numericAmount,
    startAt,
    endAt,
    durationDays: Number(plan.duration),
    dailyProfit,
    capitalReturn: !!plan.capitalReturn,
    status: "ACTIVE",
  });

  await applyWalletTransaction({
    userId: req.user._id,
    amount: numericAmount,
    direction: "DEBIT",
    type: "INVESTMENT",
    note: `Invested in ${plan.name}`,
    referenceId: investment._id,
    referenceModel: "Investment",
  });

  await distributeReferralCommission({
    sourceUserId: req.user._id,
    commissionType: "INVESTMENT",
    baseAmount: numericAmount,
    referenceId: investment._id,
    referenceModel: "Investment",
    note: "Referral investment commission",
    applyWalletTransaction,
  });

  return created(res, "Investment created", { investment });
});

const listMyInvestments = asyncHandler(async (req, res) => {
  const investments = await Investment.find({ user: req.user._id })
    .populate("plan")
    .sort({ createdAt: -1 });

  return ok(res, "Investments fetched", { investments });
});

const creditEarningsOnDemand = asyncHandler(async (req, res) => {
  const now = new Date();

  const investments = await Investment.find({
    user: req.user._id,
    status: "ACTIVE",
  });

  let creditedTotal = 0;

  for (const inv of investments) {
    const elapsedDays = Math.min(
      Number(inv.durationDays),
      Math.floor((now - new Date(inv.startAt)) / 86400000)
    );

    const dueDays = elapsedDays - Number(inv.daysCredited);

    if (dueDays > 0) {
      const amount = Number((dueDays * Number(inv.dailyProfit)).toFixed(2));

      await applyWalletTransaction({
        userId: req.user._id,
        amount,
        direction: "CREDIT",
        type: "PROFIT",
        note: `Profit credit for ${dueDays} day(s)`,
        referenceId: inv._id,
        referenceModel: "Investment",
      });

      const profitLog = await InvestmentProfit.create({
        user: req.user._id,
        investment: inv._id,
        amount,
        dueDays,
        creditedAt: now,
        note: `Profit credit for ${dueDays} day(s)`,
      });

      await distributeReferralCommission({
        sourceUserId: req.user._id,
        commissionType: "DAILY_EARNING",
        baseAmount: amount,
        referenceId: profitLog._id,
        referenceModel: "InvestmentProfit",
        note: `Referral daily earning commission for ${dueDays} day(s) profit`,
        applyWalletTransaction,
      });

      inv.daysCredited = Number(inv.daysCredited) + dueDays;
      inv.totalProfitCredited = Number(
        (Number(inv.totalProfitCredited) + amount).toFixed(2)
      );
      inv.lastCreditedAt = now;

      creditedTotal = Number((creditedTotal + amount).toFixed(2));
    }

    if (Number(inv.daysCredited) >= Number(inv.durationDays)) {
      if (inv.capitalReturn && inv.status !== "COMPLETED") {
        await applyWalletTransaction({
          userId: req.user._id,
          amount: inv.amount,
          direction: "CREDIT",
          type: "CAPITAL_RETURN",
          note: "Capital returned on completion",
          referenceId: inv._id,
          referenceModel: "Investment",
        });
      }

      inv.status = "COMPLETED";
    }

    await inv.save();
  }

  return ok(res, "Earnings credited", { creditedTotal });
});

module.exports = {
  createInvestment,
  listMyInvestments,
  creditEarningsOnDemand,
};