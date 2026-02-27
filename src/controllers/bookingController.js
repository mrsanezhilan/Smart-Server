const Booking = require("../models/Booking");
const ParkingSlot = require("../models/ParkingSlot");
const Vehicle = require("../models/Vehicle");
const PricingRule = require("../models/PricingRule");

const QRCode = require("qrcode");
const crypto = require("crypto");

/* =====================================
   CREATE BOOKING
===================================== */
exports.createBooking = async (req, res) => {
  try {
    const { slotId, vehicleId, driverName } = req.body;

    if (!slotId || !vehicleId || !driverName) {
      return res.status(400).json({
        success: false,
        message: "All fields required",
      });
    }

    /* ===== SLOT ===== */
    const slot = await ParkingSlot.findById(slotId);
    if (!slot || !slot.isEnabled || slot.isOccupied) {
      return res.status(400).json({
        success: false,
        message: "Slot not available",
      });
    }

    /* ===== VEHICLE ===== */
    const vehicle = await Vehicle.findOne({
      _id: vehicleId,
      user: req.user._id,
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    /* ===== ACTIVE BOOKING ===== */
    const active = await Booking.findOne({
      user: req.user._id,
      status: { $in: ["booked", "active"] },
    });

    if (active) {
      return res.status(400).json({
        success: false,
        message: "You already have an active booking",
      });
    }

    /* ===== PRICING RULE ===== */
    let rule = await PricingRule.findOne();

    if (!rule) {
      rule = {
        basePricePerHour: 20,
        peakStartHour: 17,
        peakEndHour: 20,
        peakMultiplier: 1.5,
        freeMinutes: 15,
        overstayPenaltyPerHour: 50,
      };
    }

    /* ===== VEHICLE MULTIPLIER ===== */
    let vehicleMultiplier = 1;
    if (vehicle.type === "4W") vehicleMultiplier = 2;
    if (vehicle.type === "3W") vehicleMultiplier = 1.5;
    if (vehicle.type === "EV") vehicleMultiplier = 1.3;

    /* ===== PEAK CHECK ===== */
    const currentHour = new Date().getHours();
    const isPeak =
      currentHour >= rule.peakStartHour &&
      currentHour < rule.peakEndHour;

    const peakMultiplier = isPeak ? rule.peakMultiplier : 1;

    /* ===== BASE PRICE ===== */
    const baseAmount =
      rule.basePricePerHour *
      vehicleMultiplier *
      peakMultiplier;

    /* ===== QR TOKEN ===== */
    const qrToken = crypto.randomBytes(24).toString("hex");

    /* ===== ENTRY VALIDITY (IMPORTANT) ===== */
    const validUntil = new Date(Date.now() + 1000 * 60 * 30); // 30 mins

    const booking = await Booking.create({
      user: req.user._id,
      slot: slotId,
      vehicle: vehicleId,
      driverName,

      pricingSnapshot: {
        basePricePerHour: rule.basePricePerHour,
        peakMultiplier,
        freeMinutes: rule.freeMinutes,
        vehicleMultiplier,
        overstayPenaltyPerHour: rule.overstayPenaltyPerHour,
      },

      baseAmount,
      totalAmount: baseAmount,
      qrToken,
      validUntil,
    });

    /* ===== QR ===== */
    const qrData = JSON.stringify({
      token: qrToken,
      bookingId: booking._id,
    });

    booking.qrCode = await QRCode.toDataURL(qrData);
    await booking.save();

    /* ===== OCCUPY SLOT ===== */
    slot.isOccupied = true;
    await slot.save();

    const populated = await Booking.findById(booking._id)
      .populate("slot")
      .populate("vehicle");

    res.status(201).json({
      success: true,
      booking: populated,
    });
  } catch (error) {
    console.error("Booking error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =====================================
   STAFF QR SCAN
===================================== */
exports.scanQR = async (req, res) => {
  try {
    const { token } = req.body;

    const booking = await Booking.findOne({ qrToken: token });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Invalid QR",
      });
    }

    /* ===== ENTRY EXPIRED ===== */
    if (
      booking.validUntil &&
      new Date() > booking.validUntil &&
      !booking.entryTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Entry time expired. Rebook required.",
      });
    }

    /* ===== ENTRY ===== */
    if (!booking.entryTime) {
      booking.entryTime = new Date();
      booking.status = "active";
      await booking.save();

      return res.json({
        success: true,
        message: "Entry recorded",
      });
    }

    /* ===== EXIT ===== */
    if (!booking.exitTime) {
      booking.exitTime = new Date();
      booking.status = "completed";

      const minutes =
        (booking.exitTime - booking.entryTime) / 60000;

      booking.durationMinutes = minutes;

      const snap = booking.pricingSnapshot;

      const billMinutes = Math.max(
        0,
        minutes - snap.freeMinutes
      );

      const hours = Math.ceil(billMinutes / 60);

      let total =
        hours *
        snap.basePricePerHour *
        snap.vehicleMultiplier *
        snap.peakMultiplier;

      /* ===== OVERSTAY ===== */
      if (hours > 24) {
        total +=
          snap.overstayPenaltyPerHour *
          Math.ceil(hours / 24);
      }

      booking.totalAmount = total;
      await booking.save();

      /* FREE SLOT */
      const slot = await ParkingSlot.findById(booking.slot);
      if (slot) {
        slot.isOccupied = false;
        await slot.save();
      }

      return res.json({
        success: true,
        message: "Exit recorded",
        totalAmount: total,
      });
    }

    return res.json({
      success: true,
      message: "Already completed",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =====================================
   MY BOOKINGS
===================================== */
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
    })
      .populate("slot")
      .populate("vehicle")
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/* =====================================
   CANCEL BOOKING
===================================== */
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    booking.status = "cancelled";
    await booking.save();

    const slot = await ParkingSlot.findById(booking.slot);
    if (slot) {
      slot.isOccupied = false;
      await slot.save();
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};