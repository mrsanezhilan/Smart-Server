const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const AuditLog = require("../models/AuditLog");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

/* ==============================
   REGISTER (WITH VEHICLE SUPPORT)
============================== */
exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      vehicleNumber,
      vehicleType,
    } = req.body;

    /* 🔎 VALIDATION */
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    /* 🔎 CHECK EXISTING USER */
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    /* 🔐 HASH PASSWORD */
    const hashedPassword = await bcrypt.hash(password, 10);

    /* ✅ CREATE USER */
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: role || "user",
      isActive: true,
    });

    /* 🚗 CREATE VEHICLE (ONLY FOR USER) */
    if (
      user.role === "user" &&
      vehicleNumber &&
      vehicleType
    ) {
      await Vehicle.create({
        user: user._id,
        number: vehicleNumber.trim().toUpperCase(),
        type: vehicleType,
      });
    }

    /* 🛡 AUDIT LOG */
    await AuditLog.create({
      action: "USER_REGISTERED",
      performedBy: user._id,
      targetId: user._id,
      description: `New ${user.role} registered (${user.email})`,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful",
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ==============================
   LOGIN
============================== */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    /* 🔎 VALIDATION */
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter email and password",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    /* 🔎 USER CHECK */
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    /* 🚫 BLOCK CHECK */
    if (!user.isActive) {
      await AuditLog.create({
        action: "BLOCKED_USER_LOGIN_ATTEMPT",
        performedBy: user._id,
        targetId: user._id,
        description: `Blocked ${user.role} tried to login`,
      });

      return res.status(403).json({
        success: false,
        message: "Account blocked. Contact admin.",
      });
    }

    /* 🔐 PASSWORD CHECK */
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    /* 🔐 JWT */
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    /* 🛡 AUDIT */
    await AuditLog.create({
      action:
        user.role === "staff"
          ? "STAFF_LOGIN"
          : user.role === "admin"
          ? "ADMIN_LOGIN"
          : "USER_LOGIN",
      performedBy: user._id,
      targetId: user._id,
      description: `${user.role} logged in`,
    });

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};