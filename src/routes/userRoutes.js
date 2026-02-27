const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
  getActiveBooking,
  getHistory,
  getAvailableSlots,
} = require("../controllers/userController");

const { protect, authorize } = require("../middleware/authMiddleware");

/* ======================================
   USER PROFILE
====================================== */
router.get("/profile", protect, authorize("user"), getProfile);
router.put("/profile", protect, authorize("user"), updateProfile);

/* ======================================
   BOOKING DATA
====================================== */
router.get("/active-booking", protect, authorize("user"), getActiveBooking);
router.get("/history", protect, authorize("user"), getHistory);

/* ======================================
   PARKING SLOTS
====================================== */
router.get("/slots", protect, authorize("user"), getAvailableSlots);

module.exports = router;