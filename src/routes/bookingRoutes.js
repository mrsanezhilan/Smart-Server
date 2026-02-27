const express = require("express");
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  cancelBooking,
  scanQR,
} = require("../controllers/bookingController");

const { protect, authorize } = require("../middleware/authMiddleware");

/* =========================================
   USER ROUTES
========================================= */

/* 🔐 All booking routes require login */
router.use(protect);

/* ✅ Create new booking */
router.post("/", authorize("user"), createBooking);

/* ✅ Get all my bookings */
router.get("/my", authorize("user"), getMyBookings);

/* ✅ Cancel booking */
router.put("/cancel/:id", authorize("user"), cancelBooking);


/* =========================================
   STAFF ROUTES (QR scan)
========================================= */

/* 🔥 Staff scan entry / exit */
router.post("/scan", authorize("staff", "admin"), scanQR);


module.exports = router;