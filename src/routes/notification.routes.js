const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");
const { listNotifications, markNotificationRead, markAllNotificationsRead, broadcast } = require("../controller/notification.controller");

router.use(protect);
router.get("/", listNotifications);
router.patch("/:id/read", markNotificationRead);
router.patch("/read-all", markAllNotificationsRead);
router.post("/broadcast", requireAdmin, broadcast);

module.exports = router;
