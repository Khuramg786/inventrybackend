const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");
const {
  listRanks,
  listActiveRanks,
  getRankById,
  createRank,
  updateRank,
  toggleRankStatus,
  deleteRank,
  getUserRankProgress
} = require("../controller/rank.controller");

// Public routes (no auth required)
router.get("/active", listActiveRanks);

// Protected routes (auth required)
router.use(protect);
router.get("/my-progress", getUserRankProgress);
router.get("/:id", getRankById);

// Admin only routes
router.get("/", requireAdmin, listRanks);
router.post("/", requireAdmin, createRank);
router.put("/:id", requireAdmin, updateRank);
router.patch("/:id/toggle", requireAdmin, toggleRankStatus);
router.delete("/:id", requireAdmin, deleteRank);

module.exports = router;
