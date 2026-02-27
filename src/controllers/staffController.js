const Booking = require("../models/Booking");
const ParkingSlot = require("../models/ParkingSlot");
const ScanLog = require("../models/ScanLog");

/* =================================================
   QR SCAN (ENTRY + EXIT)
================================================= */
exports.scanBooking = async (req, res) => {
  try {
    const { token, vehicleNumber } = req.body;

    if (!token || !vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: "QR token and vehicle required",
      });
    }

    /* ===== FIND BOOKING ===== */
    const booking = await Booking.findOne({
      qrToken: token,
      status: { $in: ["booked", "active"] },
    }).populate("vehicle");

    if (!booking) {
      await ScanLog.create({
        staff: req.user._id,
        type: "entry",
        status: "failed",
        message: "Invalid QR or completed booking",
      });

      return res.status(404).json({
        success: false,
        message: "Invalid QR",
      });
    }

    /* ===== VEHICLE MATCH ===== */
    if (
      booking.vehicle.number.trim().toLowerCase() !==
      vehicleNumber.trim().toLowerCase()
    ) {
      await ScanLog.create({
        booking: booking._id,
        staff: req.user._id,
        type: "manual",
        vehicleNumber,
        status: "failed",
        message: "Vehicle mismatch",
      });

      return res.status(400).json({
        success: false,
        message: "Vehicle mismatch",
      });
    }

    /* ===== ENTRY ===== */
    if (!booking.entryTime) {
      booking.entryTime = new Date();
      booking.status = "active";
      booking.entryStaff = req.user._id;

      await booking.save();

      await ScanLog.create({
        booking: booking._id,
        staff: req.user._id,
        type: "entry",
        vehicleNumber,
        status: "success",
      });

      return res.json({
        success: true,
        message: "Entry recorded",
        booking,
      });
    }

    /* ===== EXIT ===== */
    if (!booking.exitTime) {
      booking.exitTime = new Date();
      booking.status = "completed";
      booking.exitStaff = req.user._id;

      const minutes =
        (booking.exitTime - booking.entryTime) / 60000;

      booking.durationMinutes = Math.ceil(minutes);

      /* ===== CALCULATE FINAL BILL ===== */
      const snap = booking.pricingSnapshot;

      if (snap) {
        const billMinutes = Math.max(
          0,
          booking.durationMinutes - snap.freeMinutes
        );

        const hours = Math.ceil(billMinutes / 60);

        booking.totalAmount =
          hours *
          snap.basePricePerHour *
          snap.vehicleMultiplier *
          snap.peakMultiplier;
      }

      await booking.save();

      /* ===== FREE SLOT ===== */
      const slot = await ParkingSlot.findById(booking.slot);
      if (slot) {
        slot.isOccupied = false;
        await slot.save();
      }

      await ScanLog.create({
        booking: booking._id,
        staff: req.user._id,
        type: "exit",
        vehicleNumber,
        status: "success",
      });

      return res.json({
        success: true,
        message: "Exit recorded",
        booking,
      });
    }

    return res.json({
      success: true,
      message: "Booking already completed",
    });

  } catch (error) {
    console.error("Scan error:", error);
    res.status(500).json({ message: error.message });
  }
};


/* =================================================
   LOST QR HANDLING
================================================= */
exports.lostQR = async (req, res) => {
  try {
    const { vehicleNumber } = req.body;

    if (!vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: "Vehicle number required",
      });
    }

    const booking = await Booking.findOne({
      status: { $in: ["booked", "active"] },
    }).populate("vehicle");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No active booking",
      });
    }

    if (
      booking.vehicle.number.toLowerCase() !==
      vehicleNumber.toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        message: "Vehicle mismatch",
      });
    }

    booking.exitTime = new Date();
    booking.status = "completed";
    booking.exitStaff = req.user._id;

    await booking.save();

    await ScanLog.create({
      booking: booking._id,
      staff: req.user._id,
      type: "lost",
      vehicleNumber,
      status: "success",
    });

    /* FREE SLOT */
    const slot = await ParkingSlot.findById(booking.slot);
    if (slot) {
      slot.isOccupied = false;
      await slot.save();
    }

    res.json({
      success: true,
      message: "Manual exit completed",
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


/* =================================================
   STAFF SCAN HISTORY
================================================= */
exports.getScanHistory = async (req, res) => {
  try {
    const logs = await ScanLog.find({
      staff: req.user._id,
    })
      .populate("booking")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: logs.length,
      logs,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


/* =================================================
   DAILY STATS
================================================= */
exports.getDailyStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const entry = await ScanLog.countDocuments({
      type: "entry",
      createdAt: { $gte: today },
    });

    const exit = await ScanLog.countDocuments({
      type: "exit",
      createdAt: { $gte: today },
    });

    const activeVehicles = await Booking.countDocuments({
      status: "active",
    });

    const revenue = await Booking.aggregate([
      {
        $match: {
          status: "completed",
          exitTime: { $gte: today },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
        },
      },
    ]);

    res.json({
      success: true,
      stats: {
        todayEntries: entry,
        todayExits: exit,
        activeVehicles,
        todayRevenue: revenue[0]?.total || 0,
      },
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};