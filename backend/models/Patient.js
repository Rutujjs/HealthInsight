const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    roomNumber: { type: String, required: true },

    doctorPhone: { type: String, required: true },

    healthStatus: {
      type: String,
      enum: ["Normal", "Critical", "Stable"],
      default: "Normal",
    },

    emotionStatus: {
      type: String,
      enum: ["Normal", "Cry", "Help", "Anxious"],
      default: "Normal",
    },

    assignedNurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    hospitalId: {
      type: String,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Patient", patientSchema);
