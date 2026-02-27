const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");

/* ==============================
   LOAD ENV
============================== */
dotenv.config();

/* ==============================
   DATABASE
============================== */
connectDB();

/* ==============================
   APP INIT
============================== */
const app = express();

/* ==============================
   SECURITY
============================== */
app.use(helmet());

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
  })
);

/* ==============================
   CORS
============================== */
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

/* ==============================
   BODY PARSER
============================== */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ==============================
   LOGGER
============================== */
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

/* ==============================
   BASE ROUTE
============================== */
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Smart Parking API running",
  });
});

/* ==============================
   ROUTES
============================== */

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const staffRoutes = require("./routes/staffRoutes");
const userRoutes = require("./routes/userRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

/* ==============================
   REGISTER ROUTES (NO VERSION)
============================== */

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/user", userRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);

/* ==============================
   HEALTH CHECK
============================== */
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "OK",
    uptime: process.uptime(),
  });
});

/* ==============================
   404
============================== */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

/* ==============================
   ERROR HANDLER
============================== */
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({
    success: false,
    message: err.message || "Server error",
  });
});

/* ==============================
   SERVER
============================== */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});