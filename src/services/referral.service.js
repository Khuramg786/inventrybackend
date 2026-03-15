const User = require("../models/User");
const ReferralSettings = require("../models/ReferralSettings");
const ReferralCommission = require("../models/ReferralCommission");

const round2 = (num) => Number(Number(num).toFixed(2));

const getReferralSettings = async () => {
  let settings = await ReferralSettings.findOne({ key: "default" });

  if (!settings) {
    settings = await ReferralSettings.create({
      key: "default",
      levels: Array.from({ length: 10 }, (_, i) => ({
        level: i + 1,
        depositCommission: 0,
        investmentCommission: 0,
        dailyEarning: 0,
      })),
    });
  }

  return settings;
};

const getUplines = async (userId, maxLevels = 10) => {
  const uplines = [];
  let current = await User.findById(userId).select("referredBy");

  for (let level = 1; level <= maxLevels; level += 1) {
    if (!current || !current.referredBy) break;

    const upline = await User.findById(current.referredBy).select("_id referredBy");
    if (!upline) break;

    uplines.push({
      userId: upline._id,
      level,
    });

    current = upline;
  }

  return uplines;
};

const getPercentForType = (levelConfig, commissionType) => {
  if (commissionType === "DEPOSIT") return levelConfig.depositCommission || 0;
  if (commissionType === "INVESTMENT") return levelConfig.investmentCommission || 0;
  if (commissionType === "DAILY_EARNING") return levelConfig.dailyEarning || 0;
  return 0;
};

const getWalletTypeForCommission = (commissionType) => {
  if (commissionType === "DEPOSIT") return "REFERRAL_DEPOSIT_COMMISSION";
  if (commissionType === "INVESTMENT") return "REFERRAL_INVESTMENT_COMMISSION";
  if (commissionType === "DAILY_EARNING") return "REFERRAL_DAILY_EARNING_COMMISSION";
  return "REFERRAL_COMMISSION";
};

const distributeReferralCommission = async ({
  sourceUserId,
  commissionType,
  baseAmount,
  referenceId,
  referenceModel,
  note = "",
  applyWalletTransaction,
}) => {
  if (!sourceUserId || !baseAmount || Number(baseAmount) <= 0) return [];

  const settings = await getReferralSettings();
  const uplines = await getUplines(sourceUserId, 10);

  const created = [];

  for (const upline of uplines) {
    const levelConfig = settings.levels.find((x) => x.level === upline.level);
    if (!levelConfig) continue;

    const percent = getPercentForType(levelConfig, commissionType);
    if (!percent || percent <= 0) continue;

    const amount = round2((Number(baseAmount) * percent) / 100);
    if (amount <= 0) continue;

    const alreadyExists = await ReferralCommission.findOne({
      sourceUser: sourceUserId,
      beneficiaryUser: upline.userId,
      level: upline.level,
      commissionType,
      referenceId,
      referenceModel,
    });

    if (alreadyExists) continue;

    await ReferralCommission.create({
      sourceUser: sourceUserId,
      beneficiaryUser: upline.userId,
      level: upline.level,
      commissionType,
      baseAmount: Number(baseAmount),
      percent,
      amount,
      referenceId,
      referenceModel,
      note,
    });

    if (typeof applyWalletTransaction === "function") {
      await applyWalletTransaction({
        userId: upline.userId,
        amount,
        direction: "CREDIT",
        type: getWalletTypeForCommission(commissionType),
        note: note || `Level ${upline.level} ${commissionType} commission`,
        referenceId,
        referenceModel,
      });
    } else {
      await User.findByIdAndUpdate(upline.userId, {
        $inc: { walletBalance: amount },
      });
    }

    const incObj = {
      totalReferralEarning: amount,
    };

    if (commissionType === "DEPOSIT") {
      incObj.totalDepositCommission = amount;
    } else if (commissionType === "INVESTMENT") {
      incObj.totalInvestmentCommission = amount;
    } else if (commissionType === "DAILY_EARNING") {
      incObj.totalDailyEarningCommission = amount;
    }

    await User.findByIdAndUpdate(upline.userId, {
      $inc: incObj,
    });

    created.push({
      beneficiaryUser: upline.userId,
      level: upline.level,
      percent,
      amount,
    });
  }

  return created;
};

const updateReferralCountsOnRegistration = async (newUserId) => {
  let current = await User.findById(newUserId).select("referredBy");

  for (let level = 1; level <= 10; level += 1) {
    if (!current || !current.referredBy) break;

    if (level === 1) {
      await User.findByIdAndUpdate(current.referredBy, {
        $inc: {
          directReferralsCount: 1,
          teamCount: 1,
        },
      });
    } else {
      await User.findByIdAndUpdate(current.referredBy, {
        $inc: {
          teamCount: 1,
        },
      });
    }

    current = await User.findById(current.referredBy).select("referredBy");
  }
};

module.exports = {
  getReferralSettings,
  getUplines,
  distributeReferralCommission,
  updateReferralCountsOnRegistration,
};