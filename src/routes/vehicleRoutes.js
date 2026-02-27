const express = require("express");
const router = express.Router();

const {
  addVehicle,
  getMyVehicles,
  updateVehicle,
  deleteVehicle,
} = require("../controllers/vehicleController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect, authorize("user"));

router.post("/", addVehicle);
router.get("/my", getMyVehicles);
router.put("/:id", updateVehicle);
router.delete("/:id", deleteVehicle);

module.exports = router;