const mongoose = require("mongoose");

const parkingSlotSchema = new mongoose.Schema(
  {
    slotNumber: {
      type: String,
      required: true,
      unique: true
    },

    type: {
      type: String,
      enum: ["2W", "4W", "EV"],
      required: true
    },

    floor: {
      type: Number,
      required: true
    },

    zone: {
      type: String,
      required: true
    },

    isEnabled: {
      type: Boolean,
      default: true
    },

    isOccupied: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ParkingSlot", parkingSlotSchema);
