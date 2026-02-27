const mongoose = require("mongoose");

const pricingRuleSchema = new mongoose.Schema(
  {
    basePricePerHour: {
      type: Number,
      required: true,
      min: 0,
      default: 20,
    },

    /* ===== PEAK HOURS ===== */
    peakStartHour: {
      type: Number,
      min: 0,
      max: 23,
      default: 17, // 5 PM
    },

    peakEndHour: {
      type: Number,
      min: 0,
      max: 23,
      default: 20, // 8 PM
    },

    peakMultiplier: {
      type: Number,
      min: 1,
      default: 1.5,
    },

    /* ===== FREE TIME ===== */
    freeMinutes: {
      type: Number,
      min: 0,
      default: 15,
    },

    /* ===== FULL DAY ===== */
    fullDayPrice: {
      type: Number,
      min: 0,
      default: 200,
    },

    /* ===== VEHICLE MULTIPLIERS ===== */
    twoWMultiplier: {
      type: Number,
      default: 1,
    },

    threeWMultiplier: {
      type: Number,
      default: 1.2,
    },

    fourWMultiplier: {
      type: Number,
      default: 2,
    },

    evMultiplier: {
      type: Number,
      default: 1.3,
    },

    /* ===== OVERSTAY ===== */
    overstayPenaltyPerHour: {
      type: Number,
      min: 0,
      default: 50,
    },
  },
  { timestamps: true }
);

/* ===== VALIDATION: Prevent invalid peak range ===== */
pricingRuleSchema.pre("save", function (next) {
  if (this.peakStartHour === this.peakEndHour) {
    return next(new Error("Peak start and end hour cannot be same"));
  }
  next();
});

module.exports = mongoose.model("PricingRule", pricingRuleSchema);