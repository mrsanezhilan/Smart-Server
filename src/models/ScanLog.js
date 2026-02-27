const mongoose = require("mongoose");

const scanLogSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
    },

    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    entryStaff: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
},

exitStaff: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
},

    type: {
      type: String,
      enum: ["entry", "exit", "manual", "lost"],
      required: true,
    },

    vehicleNumber: String,

    status: {
      type: String,
      enum: ["success", "failed"],
      default: "success",
    },

    message: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("ScanLog", scanLogSchema);