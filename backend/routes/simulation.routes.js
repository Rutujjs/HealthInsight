const express = require("express");
const Patient = require("../models/Patient");
const User = require("../models/User");
const { protect, allowRoles } = require("../middleware/auth.middleware");
const patientAudioSimulator = require("../services/patientAudioSimulator");

const router = express.Router();

/**
 * START SIMULATION FOR PATIENT
 */
router.post("/start/:patientId", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { patientId } = req.params;
    const admin = await User.findById(req.user.id);

    // Validate patient belongs to admin's hospital
    const patient = await Patient.findOne({
      _id: patientId,
      hospitalId: admin.hospitalId,
    });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found in your hospital" });
    }

    // Start simulation
    const result = await patientAudioSimulator.startSimulation(patientId, admin.hospitalId);

    if (result.success) {
      res.json({ 
        message: result.message,
        patientId,
        status: 'started'
      });
    } else {
      res.status(400).json({ message: result.message });
    }

  } catch (error) {
    console.error("Start simulation error:", error);
    res.status(500).json({ message: "Failed to start simulation" });
  }
});

/**
 * STOP SIMULATION FOR PATIENT
 */
router.post("/stop/:patientId", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { patientId } = req.params;
    const admin = await User.findById(req.user.id);

    // Validate patient belongs to admin's hospital
    const patient = await Patient.findOne({
      _id: patientId,
      hospitalId: admin.hospitalId,
    });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found in your hospital" });
    }

    // Stop simulation
    const result = await patientAudioSimulator.stopSimulation(patientId);

    if (result.success) {
      res.json({ 
        message: result.message,
        patientId,
        status: 'stopped'
      });
    } else {
      res.status(400).json({ message: result.message });
    }

  } catch (error) {
    console.error("Stop simulation error:", error);
    res.status(500).json({ message: "Failed to stop simulation" });
  }
});

/**
 * ASSIGN AUDIO PROFILE TO PATIENT
 */
router.post("/assign-profile/:patientId", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { profile } = req.body;
    const admin = await User.findById(req.user.id);

    if (!profile) {
      return res.status(400).json({ message: "Audio profile is required" });
    }

    // Validate patient belongs to admin's hospital
    const patient = await Patient.findOne({
      _id: patientId,
      hospitalId: admin.hospitalId,
    });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found in your hospital" });
    }

    // Assign audio profile
    const result = await patientAudioSimulator.assignAudioProfile(patientId, profile);

    if (result.success) {
      res.json({ 
        message: result.message,
        patientId,
        profile
      });
    } else {
      res.status(400).json({ message: result.message });
    }

  } catch (error) {
    console.error("Assign profile error:", error);
    res.status(500).json({ message: "Failed to assign audio profile" });
  }
});

/**
 * GET SIMULATION STATUS FOR ALL PATIENTS
 */
router.get("/status", protect, allowRoles("admin"), async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);

    // Get all patients for this hospital
    const patients = await Patient.find({
      hospitalId: admin.hospitalId,
    }).select("_id name");

    // Get simulation status for each patient
    const patientsWithStatus = patients.map(patient => ({
      _id: patient._id,
      name: patient.name,
      simulation: patientAudioSimulator.getSimulationStatus(patient._id.toString())
    }));

    res.json(patientsWithStatus);

  } catch (error) {
    console.error("Get simulation status error:", error);
    res.status(500).json({ message: "Failed to get simulation status" });
  }
});

module.exports = router;