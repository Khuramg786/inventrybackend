const express = require("express");
const router = express.Router();
const { 
  listActivePaymentMethods, 
  listAllPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
  togglePaymentMethod
} = require("../controller/paymentMethod.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");

// Public routes
router.get("/", listActivePaymentMethods);

// Admin only routes
router.get("/admin/all", protect, requireAdmin, listAllPaymentMethods);
router.post("/", protect, requireAdmin, createPaymentMethod);
router.put("/:id", protect, requireAdmin, updatePaymentMethod);
router.delete("/:id", protect, requireAdmin, deletePaymentMethod);
router.patch("/:id/toggle", protect, requireAdmin, togglePaymentMethod);

module.exports = router;
