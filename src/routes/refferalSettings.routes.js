const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");

const {
  getReferralSettings,
  updateReferralSettingsAll,
  updateReferralSettingsOneLevel,
  getReferralSettingsPublic,
} = require("../controller/referralSettings.controller");

// Public
router.get("/", getReferralSettingsPublic);

// Admin
router.get("/get-referral-admin", protect, requireAdmin, getReferralSettings);
router.put("/edit-referral", protect, requireAdmin, updateReferralSettingsAll);
router.patch("/referral/levels/:level", protect, requireAdmin, updateReferralSettingsOneLevel);

module.exports = router;