const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { getImageKitAuth } = require("../controller/upload.controller");

router.get("/imagekit-auth", protect, getImageKitAuth);

module.exports = router;