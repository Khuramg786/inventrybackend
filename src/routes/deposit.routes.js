const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");
const { validate } = require("../middleware/validate.middleware");

const {
  createDepositValidator,
  adminDepositReviewValidator,
} = require("../validators/deposit.validator");

const {
  createDeposit,
  myDeposits,
  pendingDeposits,
  reviewDeposit,
  allDeposits,
} = require("../controller/deposit.controller");

router.use(protect);

router.post(
  "/",
  validate(createDepositValidator),
  createDeposit
);

router.get("/my", myDeposits);

router.get("/admin/all",
  requireAdmin,
  allDeposits
);

router.get("/admin/pending",
  requireAdmin,
  pendingDeposits
);

router.patch(
  "/admin/:id/review",
  requireAdmin,
  validate(adminDepositReviewValidator),
  reviewDeposit
);

module.exports = router;
