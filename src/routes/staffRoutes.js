// src/routes/staffRoutes.js

const express = require("express");
const router = express.Router();

const staffController = require("../controllers/staffController");
const { protect, authorize } = require("../middleware/authMiddleware");

/* =====================================
   STAFF AUTH
===================================== */
router.use(protect);
router.use(authorize("staff"));

/* =====================================
   QR SCAN
===================================== */
router.post("/scan", staffController.scanBooking);

/* =====================================
   LOST QR
===================================== */
router.post("/lost", staffController.lostQR);

/* =====================================
   HISTORY
===================================== */
router.get("/history", staffController.getScanHistory);

/* =====================================
   DASHBOARD STATS
===================================== */
router.get("/stats", staffController.getDailyStats);

module.exports = router;