const Vehicle = require("../models/Vehicle");
const AuditLog = require("../models/AuditLog");

/* =========================================
   🚗 ADD VEHICLE
========================================= */
exports.addVehicle = async (req, res) => {
  try {
    const { number, type, brand } = req.body;

    if (!number || !type) {
      return res.status(400).json({
        success: false,
        message: "Vehicle number and type required",
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const normalizedNumber = number.toUpperCase().trim();

    // Prevent duplicate vehicles for same user
    const exists = await Vehicle.findOne({
      user: req.user._id,
      number: normalizedNumber,
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Vehicle already added",
      });
    }

    const vehicle = await Vehicle.create({
      user: req.user._id,
      number: normalizedNumber,
      type,
      brand: brand || "",
    });

    // 🔐 Audit
    await AuditLog.create({
      action: "VEHICLE_ADDED",
      performedBy: req.user._id,
      targetId: vehicle._id,
      description: `Vehicle ${vehicle.number} added`,
    });

    res.status(201).json({
      success: true,
      vehicle,
    });
  } catch (error) {
    console.error("Add vehicle error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================
   📋 GET MY VEHICLES
========================================= */
exports.getMyVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: vehicles.length,
      vehicles,
    });
  } catch (error) {
    console.error("Vehicle fetch error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================
   ✏️ UPDATE VEHICLE
========================================= */
exports.updateVehicle = async (req, res) => {
  try {
    const { number, type, brand } = req.body;

    const vehicle = await Vehicle.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    if (number) vehicle.number = number.toUpperCase().trim();
    if (type) vehicle.type = type;
    if (brand) vehicle.brand = brand;

    await vehicle.save();

    await AuditLog.create({
      action: "VEHICLE_UPDATED",
      performedBy: req.user._id,
      targetId: vehicle._id,
      description: `Vehicle ${vehicle.number} updated`,
    });

    res.status(200).json({
      success: true,
      vehicle,
    });
  } catch (error) {
    console.error("Vehicle update error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================
   ❌ DELETE VEHICLE
========================================= */
exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    await AuditLog.create({
      action: "VEHICLE_DELETED",
      performedBy: req.user._id,
      targetId: vehicle._id,
      description: `Vehicle ${vehicle.number} removed`,
    });

    res.status(200).json({
      success: true,
      message: "Vehicle deleted",
    });
  } catch (error) {
    console.error("Delete vehicle error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================
   📊 ADMIN: GET ALL VEHICLES (optional)
========================================= */
exports.getAllVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      vehicles,
    });
  } catch (error) {
    console.error("Admin vehicle fetch error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};