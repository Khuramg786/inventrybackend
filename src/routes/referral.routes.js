const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const { getMyReferralStats } = require("../controller/referral.cotroller");

router.use(protect);

router.get("/me", getMyReferralStats);

module.exports = router;