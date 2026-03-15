const User = require("../models/User");
const ReferralCommission = require("../models/ReferralCommission");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/apiResponse");

const getMyReferralStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const me = await User.findById(userId).select(
    "name email referralCode totalReferralEarning directReferralsCount teamCount"
  );

  const allUsers = await User.find({
    referredBy: { $ne: null },
  }).select("name email referredBy createdAt");

  const queue = [{ userId: String(userId), level: 1 }];
  const visited = new Set([String(userId)]);
  const referrals = [];

  while (queue.length > 0) {
    const current = queue.shift();

    const children = allUsers.filter(
      (u) => u.referredBy && String(u.referredBy) === current.userId
    );

    for (const child of children) {
      const childId = String(child._id);
      if (visited.has(childId)) continue;

      visited.add(childId);

      const commissionAgg = await ReferralCommission.aggregate([
        {
          $match: {
            beneficiaryUser: me._id,
            sourceUser: child._id,
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ]);

      const commissionEarned = Number(commissionAgg?.[0]?.total || 0);

      referrals.push({
        _id: child._id,
        name: child.name,
        email: child.email,
        level: current.level,
        joinedAt: child.createdAt,
        commissionEarned,
      });

      if (current.level < 10) {
        queue.push({
          userId: childId,
          level: current.level + 1,
        });
      }
    }
  }

  return ok(res, "Referral stats fetched", {
    referralCode: me.referralCode || "",
    totalReferralEarning: Number(me.totalReferralEarning || 0),
    directReferralsCount: Number(me.directReferralsCount || 0),
    teamCount: Number(me.teamCount || 0),
    referrals,
  });
});

module.exports = {
  getMyReferralStats,
};