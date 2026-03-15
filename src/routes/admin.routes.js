const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");
const { getDashboard, listUsers, updateUserStatus, adjustUserWallet, createUser, deleteUser, getUserById, updateUser } = require("../controller/admin.controller");

router.use(protect, requireAdmin);
router.get("/dashboard", getDashboard);
router.get("/users", listUsers);
router.post("/newusers", createUser); // <-- یہ line add کریں
router.patch("/users/:id/status", updateUserStatus);
router.patch("/users/:id/wallet", adjustUserWallet);
router.delete("/users/:id", deleteUser); // delete user
router.get("/users/:id", getUserById);  // single user
router.patch("/users/:id/update", updateUser); // update user info
module.exports = router;
