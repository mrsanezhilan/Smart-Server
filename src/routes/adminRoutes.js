const express = require("express");
const router = express.Router();

const {
  // Dashboard
  getDashboardStats,

  // User
  getAllUsers,
  toggleUserStatus,

  // Staff
  addStaff,
  getAllStaff,
  toggleStaffStatus,

  // Slots
  addSlot,
  getAllSlots,
  toggleSlotStatus,

  // Monitoring
  getLiveMonitoring,

  // Analytics
  getRevenueReport,
  getFullAnalytics,
  downloadExcelReport,
  downloadPDFReport,

  // Security
  getAuditLogs,

  // Pricing
  getPricingRules,
  updatePricingRules

} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

/* =====================================================
   🔐 GLOBAL ADMIN PROTECTION
===================================================== */

router.use(protect);
router.use(authorize("admin"));

/* =====================================================
   📊 DASHBOARD ROUTES
===================================================== */

router.route("/dashboard")
  .get(getDashboardStats);

/* =====================================================
   👤 USER MANAGEMENT ROUTES
===================================================== */

router.route("/users")
  .get(getAllUsers);

router.route("/users/:id/toggle")
  .patch(toggleUserStatus);

/* =====================================================
   🧑‍✈️ STAFF MANAGEMENT ROUTES
===================================================== */

router.route("/staff")
  .post(addStaff)
  .get(getAllStaff);

router.route("/staff/:id/toggle")
  .patch(toggleStaffStatus);

/* =====================================================
   🅿️ SLOT MANAGEMENT ROUTES
===================================================== */

router.route("/slots")
  .post(addSlot)
  .get(getAllSlots);

router.route("/slots/:id/toggle")
  .patch(toggleSlotStatus);

/* =====================================================
   💰 PRICING & RULES ROUTES
===================================================== */

router.route("/pricing")
  .get(getPricingRules)     // Get current pricing
  .put(updatePricingRules); // Update pricing rules

/* =====================================================
   📊 LIVE MONITORING ROUTES
===================================================== */

router.route("/monitoring")
  .get(getLiveMonitoring);

  
router.route("/analytics/full")
  .get(getFullAnalytics);

router.route("/analytics/excel")
  .get(downloadExcelReport);

router.route("/analytics/pdf")
  .get(downloadPDFReport);


/* =====================================================
   🔐 SECURITY ROUTES
===================================================== */

router.route("/security/logs")
  .get(getAuditLogs);

/* =====================================================
   🩺 ADMIN HEALTH CHECK
===================================================== */

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Admin API healthy"
  });
});

module.exports = router;
