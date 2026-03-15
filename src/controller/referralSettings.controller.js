const ReferralSettings = require("../models/ReferralSettings");

const ZERO_LEVELS = Array.from({ length: 10 }, (_, i) => ({
  level: i + 1,
  depositCommission: 0,
  investmentCommission: 0,
  dailyEarning: 0,
}));

const sortLevels = (levels) => [...levels].sort((a, b) => a.level - b.level);

const getOrCreateZero = async (updatedBy = null) => {
  let doc = await ReferralSettings.findOne({ key: "default" });
  if (!doc) {
    doc = await ReferralSettings.create({
      key: "default",
      levels: ZERO_LEVELS,
      updatedBy,
    });
  }
  return doc;
};

// GET admin settings (or for testing)
// GET /api/referral-settings/get-referral-admin
const getReferralSettings = async (req, res) => {
  const doc = await getOrCreateZero(req.user?._id || null);

  return res.json({
    success: true,
    message: "Referral settings fetched successfully",
    data: { settings: doc },
  });
};

// PUT update all (multiple change)
// PUT /api/referral-settings/edit-referral
const updateReferralSettingsAll = async (req, res) => {
  const { levels } = req.body;

  if (!Array.isArray(levels)) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: ["levels must be an array"],
    });
  }

  if (levels.length !== 10) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: ["levels must contain exactly 10 items"],
    });
  }

  const seen = new Set();
  const errors = [];
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);

  levels.forEach((row, i) => {
    if (!row || typeof row !== "object") {
      errors.push(`levels[${i}] must be an object`);
      return;
    }

    const { level, depositCommission, investmentCommission, dailyEarning } = row;

    if (!isNum(level) || level < 1 || level > 10) errors.push(`levels[${i}].level must be number 1..10`);
    if (isNum(level)) {
      if (seen.has(level)) errors.push(`Duplicate level: ${level}`);
      seen.add(level);
    }

    if (!isNum(depositCommission) || depositCommission < 0) errors.push(`levels[${i}].depositCommission must be number >= 0`);
    if (!isNum(investmentCommission) || investmentCommission < 0) errors.push(`levels[${i}].investmentCommission must be number >= 0`);
    if (!isNum(dailyEarning) || dailyEarning < 0) errors.push(`levels[${i}].dailyEarning must be number >= 0`);
  });

  for (let lvl = 1; lvl <= 10; lvl++) {
    if (!seen.has(lvl)) errors.push(`Missing level ${lvl}`);
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: "Validation error", errors });
  }

  const doc = await ReferralSettings.findOneAndUpdate(
    { key: "default" },
    { $set: { levels: sortLevels(levels), updatedBy: req.user?._id || null } },
    { new: true, upsert: true }
  );

  return res.json({
    success: true,
    message: "Referral settings saved successfully",
    data: { settings: doc },
  });
};

// PATCH update one level (single change)
// PATCH /api/referral-settings/referral/levels/:level
const updateReferralSettingsOneLevel = async (req, res) => {
  const levelNum = Number(req.params.level);
  if (!Number.isFinite(levelNum) || levelNum < 1 || levelNum > 10) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: ["level param must be 1..10"],
    });
  }

  const { depositCommission, investmentCommission, dailyEarning } = req.body;

  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const errors = [];

  if (depositCommission !== undefined && (!isNum(depositCommission) || depositCommission < 0))
    errors.push("depositCommission must be number >= 0");
  if (investmentCommission !== undefined && (!isNum(investmentCommission) || investmentCommission < 0))
    errors.push("investmentCommission must be number >= 0");
  if (dailyEarning !== undefined && (!isNum(dailyEarning) || dailyEarning < 0))
    errors.push("dailyEarning must be number >= 0");

  if (errors.length) return res.status(400).json({ success: false, message: "Validation error", errors });

  const doc = await getOrCreateZero(req.user?._id || null);

  const idx = doc.levels.findIndex((x) => x.level === levelNum);
  if (idx === -1) return res.status(404).json({ success: false, message: "Level not found" });

  if (depositCommission !== undefined) doc.levels[idx].depositCommission = depositCommission;
  if (investmentCommission !== undefined) doc.levels[idx].investmentCommission = investmentCommission;
  if (dailyEarning !== undefined) doc.levels[idx].dailyEarning = dailyEarning;

  doc.levels = sortLevels(doc.levels);
  doc.updatedBy = req.user?._id || null;

  await doc.save();

  return res.json({
    success: true,
    message: `Level ${levelNum} updated successfully`,
    data: { settings: doc },
  });
};

// PUBLIC get (user side)
// GET /api/referral-settings
const getReferralSettingsPublic = async (req, res) => {
  const doc = await getOrCreateZero(null);

  return res.json({
    success: true,
    message: "Referral settings fetched successfully",
    data: { levels: doc.levels, updatedAt: doc.updatedAt },
  });
};

module.exports = {
  getReferralSettings,
  updateReferralSettingsAll,
  updateReferralSettingsOneLevel,
  getReferralSettingsPublic,
};