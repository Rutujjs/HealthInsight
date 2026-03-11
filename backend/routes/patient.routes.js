const express = require("express");
const Patient = require("../models/Patient");
const User = require("../models/User");
const { protect, allowRoles } = require("../middleware/auth.middleware");
const { getIO } = require("../socket");

const router = express.Router();

/**
 * ADD PATIENT
 */
router.post("/", protect, allowRoles("admin"), async (req, res) => {
  const { name, roomNumber, doctorPhone } = req.body;

  if (!name || !roomNumber || !doctorPhone) {
    return res.status(400).json({ message: "All fields required" });
  }

  const admin = await User.findById(req.user.id);

  const patient = await Patient.create({
    name,
    roomNumber,
    doctorPhone,
    hospitalId: admin.hospitalId,
  });

  // Emit socket event for real-time updates
  getIO().emit("patient-added", {
    hospitalId: admin.hospitalId,
    patient: {
      _id: patient._id,
      name: patient.name,
      roomNumber: patient.roomNumber,
      doctorPhone: patient.doctorPhone,
      healthStatus: patient.healthStatus,
      emotionStatus: patient.emotionStatus,
      assignedNurse: patient.assignedNurse,
    },
  });

  res.status(201).json({ patient });
});

/**
 * GET PATIENTS (Admin)
 */
router.get("/", protect, allowRoles("admin"), async (req, res) => {
  const admin = await User.findById(req.user.id);

  const patients = await Patient.find({
    hospitalId: admin.hospitalId,
  }).populate("assignedNurse", "name email");

  res.json(patients);
});

/**
 * ASSIGN NURSE
 */
router.put("/:patientId/assign-nurse", protect, allowRoles("admin"), async (req, res) => {
  const { nurseId } = req.body;

  const admin = await User.findById(req.user.id);

  const patient = await Patient.findOne({
    _id: req.params.patientId,
    hospitalId: admin.hospitalId,
  });

  const nurse = await User.findOne({
    _id: nurseId,
    role: "nurse",
    hospitalId: admin.hospitalId,
  });

  patient.assignedNurse = nurse._id;
  await patient.save();

  // Emit hospital-specific socket event
  getIO().emit("assignment-updated", {
    hospitalId: admin.hospitalId,
    patientId: patient._id,
    nurseId: nurse._id,
  });

  res.json({ success: true });
});

/**
 * GET ASSIGNED PATIENTS (Nurse)
 */
router.get("/assigned/me", protect, allowRoles("nurse"), async (req, res) => {
  const patients = await Patient.find({
    assignedNurse: req.user.id,
  }).select("name roomNumber doctorPhone healthStatus emotionStatus");

  res.json(patients);
});

/**
 * DELETE PATIENT (Admin) - Discharge
 */
router.delete("/:patientId", protect, allowRoles("admin"), async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    const { patientId } = req.params;

    // Find and delete the patient
    const patient = await Patient.findOneAndDelete({
      _id: patientId,
      hospitalId: admin.hospitalId,
    });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Emit socket event
    getIO().emit("patient-discharged", {
      hospitalId: admin.hospitalId,
      patientId: patientId,
    });

    res.json({ message: "Patient discharged successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
