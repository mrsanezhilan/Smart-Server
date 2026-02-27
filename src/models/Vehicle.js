const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    number: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["2W", "3W", "4W", "EV"],
      required: true,
    },
    brand: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);