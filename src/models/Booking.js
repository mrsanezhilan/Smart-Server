const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    /* ===== USER ===== */
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ParkingSlot",
      required: true,
      index: true,
    },

    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    driverName: {
      type: String,
      required: true,
      trim: true,
    },

    /* ===== BOOKING TYPE ===== */
    bookingType: {
      type: String,
      enum: ["hourly", "fullDay"],
      default: "hourly",
    },

    /* ===== STATUS ===== */
    status: {
      type: String,
      enum: ["booked", "active", "completed", "cancelled"],
      default: "booked",
      index: true,
    },

    /* ===== QR SECURITY ===== */
    qrCode: String,

    qrToken: {
      type: String,
      unique: true,
      index: true,
    },

    /* ===== VALIDITY ===== */
    validUntil: Date, // 🔥 must exist for staff validation

    /* ===== TIMINGS ===== */
    entryTime: Date, // ❌ remove default
    exitTime: Date,

    durationMinutes: {
      type: Number,
      default: 0,
    },

    /* ===== PRICING SNAPSHOT ===== */
    pricingSnapshot: {
      basePricePerHour: Number,
      peakMultiplier: Number,
      freeMinutes: Number,
      vehicleMultiplier: Number,
      fullDayPrice: Number,
      overstayPenaltyPerHour: Number,
    },

    /* ===== BILLING ===== */
    baseAmount: {
      type: Number,
      default: 0,
    },

    peakAmount: {
      type: Number,
      default: 0,
    },

    overstayAmount: {
      type: Number,
      default: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
    },

    totalAmount: {
      type: Number,
      default: 0,
    },

    /* ===== PAYMENT ===== */
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "upi", "card", "wallet"],
    },

    paymentId: String,
  },
  { timestamps: true }
);

/* ===== INDEX ===== */
bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ slot: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);