const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema({

  action: {
    type: String,
    required: true
  },

  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  targetId: {
    type: mongoose.Schema.Types.ObjectId
  },

  details: {
    type: Object
  }

}, { timestamps: true });

module.exports = mongoose.model("AuditLog", auditSchema);
