const User = require("../models/User");
const Booking = require("../models/Booking");
const ParkingSlot = require("../models/ParkingSlot");

/* ===============================
   GET PROFILE
================================ */
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ===============================
   UPDATE PROFILE
================================ */
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    /* ===== VALIDATION ===== */
    if (!name && !phone) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    const updateData = {};

    if (name) updateData.name = name.trim();
    if (phone) updateData.phone = phone.trim();

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Profile update failed",
    });
  }
};

/* ===============================
   ACTIVE BOOKING
================================ */
exports.getActiveBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      user: req.user._id,
      status: { $in: ["booked", "active"] },
    })
      .populate("slot")
      .populate("vehicle")
      .lean();

    return res.status(200).json({
      success: true,
      booking: booking || null,
    });
  } catch (error) {
    console.error("Active booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active booking",
    });
  }
};

/* ===============================
   BOOKING HISTORY
================================ */
exports.getHistory = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
      status: { $in: ["completed", "cancelled"] },
    })
      .populate("slot")
      .populate("vehicle")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      success: false,
      message: "History fetch failed",
    });
  }
};

/* ===============================
   GET AVAILABLE SLOTS
================================ */
exports.getAvailableSlots = async (req, res) => {
  try {
    const slots = await ParkingSlot.find({
      isEnabled: true,
      isOccupied: false,
    })
      .sort({ floor: 1, slotNumber: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: slots.length,
      slots,
    });
  } catch (error) {
    console.error("Slot fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch slots",
    });
  }
};