const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ParkingSlot = require("../models/ParkingSlot");
const Booking = require("../models/Booking");
const AuditLog = require("../models/AuditLog");
const PricingRule = require("../models/PricingRule");
const excelJS = require("exceljs");
const PDFDocument = require("pdfkit");


/* =====================================================
   📊 DASHBOARD OVERVIEW
===================================================== */

exports.getDashboardStats = async (req, res) => {
  try {
    const totalSlots = await ParkingSlot.countDocuments();
    const availableSlots = await ParkingSlot.countDocuments({ isAvailable: true });
    const occupiedSlots = totalSlots - availableSlots;

    const activeBookings = await Booking.countDocuments({ status: "active" });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayRevenueData = await Booking.aggregate([
      { $match: { createdAt: { $gte: today }, status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    const todayRevenue = todayRevenueData[0]?.total || 0;

    /* ================= USER STATS ================= */

    const totalUsers = await User.countDocuments({ role: "user" });
    const activeUsers = await User.countDocuments({ role: "user", isActive: true });
    const blockedUsers = await User.countDocuments({ role: "user", isActive: false });

    const totalStaff = await User.countDocuments({ role: "staff" });

    return res.status(200).json({
      success: true,
      totalSlots,
      availableSlots,
      occupiedSlots,
      activeBookings,
      todayRevenue,

      // 🔥 NEW
      totalUsers,
      activeUsers,
      blockedUsers,
      totalStaff
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



/* =====================================================
   👤 USER MANAGEMENT
===================================================== */

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: "user" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    await AuditLog.create({
      action: "USER_STATUS_TOGGLE",
      performedBy: req.user._id,
      targetId: user._id,
      description: `User ${user.isActive ? "activated" : "blocked"}`
    });

    return res.status(200).json({
      success: true,
      message: `User ${user.isActive ? "activated" : "blocked"} successfully`
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/* =====================================================
   🧑‍✈️ STAFF MANAGEMENT
===================================================== */

// ➤ ADD STAFF
exports.addStaff = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 🔥 Validate
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const staff = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "staff",
      isActive: true
    });

    // 🔐 Audit log
    await AuditLog.create({
      action: "STAFF_CREATED",
      performedBy: req.user?._id,
      targetId: staff._id,
      description: `Staff ${staff.email} created`
    });

    return res.status(201).json({
      success: true,
      message: "Staff created successfully",
      staff
    });

  } catch (error) {
    console.error("Add staff error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating staff"
    });
  }
};


// ➤ GET ALL STAFF
exports.getAllStaff = async (req, res) => {
  try {
    const staff = await User.find({ role: "staff" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      staff
    });

  } catch (error) {
    console.error("Get staff error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching staff"
    });
  }
};


// ➤ TOGGLE STAFF STATUS
exports.toggleStaffStatus = async (req, res) => {
  try {
    const staff = await User.findOne({
      _id: req.params.id,
      role: "staff"
    });

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff not found"
      });
    }

    staff.isActive = !staff.isActive;
    await staff.save();

    await AuditLog.create({
      action: "STAFF_STATUS_TOGGLE",
      performedBy: req.user?._id,
      targetId: staff._id,
      description: `Staff ${staff.email} ${staff.isActive ? "enabled" : "disabled"}`
    });

    return res.status(200).json({
      success: true,
      message: `Staff ${staff.isActive ? "enabled" : "disabled"} successfully`
    });

  } catch (error) {
    console.error("Toggle staff error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating staff"
    });
  }
};


/* =====================================================
   🅿️ SLOT MANAGEMENT
===================================================== */

// ➤ ADD NEW SLOT
exports.addSlot = async (req, res) => {
  try {
    const { slotNumber, type, floor, zone } = req.body;

    if (!slotNumber || !type || !floor || !zone) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const existing = await ParkingSlot.findOne({ slotNumber });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Slot number already exists"
      });
    }

    const slot = await ParkingSlot.create({
      slotNumber,
      type,
      floor,
      zone,
      isEnabled: true,
      isOccupied: false
    });

    // Audit Log
    await AuditLog.create({
      action: "SLOT_CREATED",
      performedBy: req.user._id,
      targetId: slot._id,
      description: `Slot ${slot.slotNumber} created`
    });

    return res.status(201).json({
      success: true,
      slot
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



// ➤ GET ALL SLOTS + UTILIZATION
exports.getAllSlots = async (req, res) => {
  try {
    const slots = await ParkingSlot.find()
      .sort({ createdAt: -1 });

    const totalSlots = await ParkingSlot.countDocuments();

    const occupiedSlots = await ParkingSlot.countDocuments({
      isOccupied: true,
      isEnabled: true
    });

    const availableSlots = await ParkingSlot.countDocuments({
      isOccupied: false,
      isEnabled: true
    });

    const disabledSlots = await ParkingSlot.countDocuments({
      isEnabled: false
    });

    return res.status(200).json({
      success: true,
      slots,
      utilization: {
        totalSlots,
        occupiedSlots,
        availableSlots,
        disabledSlots,
        usagePercentage:
          totalSlots > 0
            ? ((occupiedSlots / totalSlots) * 100).toFixed(2)
            : 0
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



// ➤ ENABLE / DISABLE SLOT
exports.toggleSlotStatus = async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id);

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: "Slot not found"
      });
    }

    slot.isEnabled = !slot.isEnabled;
    await slot.save();

    await AuditLog.create({
      action: "SLOT_STATUS_TOGGLE",
      performedBy: req.user._id,
      targetId: slot._id,
      description: `Slot ${slot.slotNumber} ${
        slot.isEnabled ? "enabled" : "disabled"
      }`
    });

    return res.status(200).json({
      success: true,
      message: `Slot ${
        slot.isEnabled ? "enabled" : "disabled"
      } successfully`
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
/* =====================================================
   📊 LIVE MONITORING
===================================================== */

exports.getLiveMonitoring = async (req, res) => {
  try {
    const totalSlots = await ParkingSlot.countDocuments();

    const occupiedSlots = await ParkingSlot.countDocuments({
      isOccupied: true,
      isEnabled: true
    });

    const availableSlots = await ParkingSlot.countDocuments({
      isOccupied: false,
      isEnabled: true
    });

    const disabledSlots = await ParkingSlot.countDocuments({
      isEnabled: false
    });

    const recentBookings = await Booking.find()
      .populate("user", "name email")
      .populate("slot", "slotNumber type floor zone")
      .sort({ createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      success: true,
      summary: {
        totalSlots,
        occupiedSlots,
        availableSlots,
        disabledSlots,
        usagePercentage:
          totalSlots > 0
            ? ((occupiedSlots / totalSlots) * 100).toFixed(2)
            : 0
      },
      recentBookings
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/* =====================================================
   📈 ANALYTICS
===================================================== */
exports.getFullAnalytics = async (req, res) => {
  try {
    // DAILY REVENUE
    const dailyRevenue = await Booking.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" }
          },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.year": -1, "_id.month": -1, "_id.day": -1 } },
      { $limit: 7 }
    ]);

    // MONTHLY REVENUE
    const monthlyRevenue = await Booking.aggregate([
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ]);

    // PEAK USAGE HOUR
    const peakUsage = await Booking.aggregate([
      {
        $group: {
          _id: { hour: { $hour: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    // MOST USED SLOTS
    const mostUsedSlots = await Booking.aggregate([
      {
        $group: {
          _id: "$slot",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const populatedSlots = await ParkingSlot.populate(
      mostUsedSlots,
      { path: "_id", select: "slotNumber type floor" }
    );

    // TOTAL VEHICLES
    const totalVehicles = await Booking.countDocuments();

    return res.status(200).json({
      success: true,
      analytics: {
        dailyRevenue,
        monthlyRevenue,
        peakUsage: peakUsage[0] || null,
        mostUsedSlots: populatedSlots,
        totalVehicles
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.downloadExcelReport = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email")
      .populate("slot", "slotNumber");

    const workbook = new excelJS.Workbook();
    const worksheet = workbook.addWorksheet("Parking Report");

    worksheet.columns = [
      { header: "User", key: "user", width: 20 },
      { header: "Slot", key: "slot", width: 15 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Date", key: "date", width: 25 }
    ];

    bookings.forEach((b) => {
      worksheet.addRow({
        user: b.user?.name,
        slot: b.slot?.slotNumber,
        amount: b.amount,
        status: b.status,
        date: b.createdAt
      });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=parking-report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.downloadPDFReport = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name")
      .populate("slot", "slotNumber");

    const doc = new PDFDocument();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=report.pdf");

    doc.pipe(res);

    doc.fontSize(18).text("Smart Parking Report", { align: "center" });
    doc.moveDown();

    bookings.forEach((b) => {
      doc.fontSize(12).text(
        `User: ${b.user?.name} | Slot: ${b.slot?.slotNumber} | ₹${b.amount}`
      );
    });

    doc.end();

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


/* =====================================================
   🔐 SECURITY - AUDIT LOGS + NOTIFICATION SUMMARY
===================================================== */

exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate("performedBy", "name email")
      .sort({ createdAt: -1 })
      .limit(50);

    // Define what is considered critical
    const criticalActions = [
      "USER_STATUS_TOGGLE",
      "STAFF_STATUS_TOGGLE",
      "SLOT_STATUS_TOGGLE"
    ];

    const criticalLogs = logs.filter(
      (log) =>
        log.action &&
        criticalActions.includes(log.action)
    );

    const criticalCount = criticalLogs.length;

    const recentCritical =
      criticalLogs.length > 0 ? criticalLogs[0] : null;

    return res.status(200).json({
      success: true,
      logs,
      notification: {
        criticalCount,
        latestCritical: recentCritical
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};




/* =====================================================
    Get Pricing Rules (for Admin DASHBOARD)
===================================================== */

exports.getPricingRules = async (req, res) => {
  try {
    let rule = await PricingRule.findOne();

    if (!rule) {
      rule = await PricingRule.create({});
    }

    return res.status(200).json({
      success: true,
      rule
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// > Update Pricing Rules 

exports.updatePricingRules = async (req, res) => {
  try {
    const {
      basePricePerHour,
      peakStartHour,
      peakEndHour,
      peakMultiplier,
      freeMinutes,
      overstayPenaltyPerHour
    } = req.body;

    let rule = await PricingRule.findOne();

    if (!rule) {
      rule = new PricingRule();
    }

    rule.basePricePerHour = basePricePerHour;
    rule.peakStartHour = peakStartHour;
    rule.peakEndHour = peakEndHour;
    rule.peakMultiplier = peakMultiplier;
    rule.freeMinutes = freeMinutes;
    rule.overstayPenaltyPerHour = overstayPenaltyPerHour;

    await rule.save();

    return res.status(200).json({
      success: true,
      message: "Pricing rules updated",
      rule
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
