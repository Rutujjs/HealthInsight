const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Patient = require("../models/Patient");
const { protect, allowRoles } = require("../middleware/auth.middleware");
const { getIO } = require("../socket");

const router = express.Router();

/**
 * GET NURSES (Admin)
 */
router.get("/", protect, allowRoles("admin"), async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    
    const nurses = await User.find({
      role: "nurse",
      hospitalId: admin.hospitalId,
    }).select("name email isActive");

    res.json(nurses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * REGISTER NURSE (Admin)
 */
router.post("/add-nurse", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const admin = await User.findById(req.user.id);
    if (!admin?.hospitalId) {
      return res.status(400).json({ message: "Admin hospital missing" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const nurse = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: "nurse",
      hospitalId: admin.hospitalId,
    });

    // Emit socket event for real-time updates
    getIO().emit("nurse-added", {
      hospitalId: admin.hospitalId,
      nurse: {
        _id: nurse._id,
        name: nurse.name,
        email: nurse.email,
        isActive: nurse.isActive,
      },
    });

    res.status(201).json({
      nurse: {
        _id: nurse._id,
        name: nurse.name,
        email: nurse.email,
        isActive: nurse.isActive,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * DELETE NURSE (Admin)
 */
router.delete("/:nurseId", protect, allowRoles("admin"), async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    const { nurseId } = req.params;

    // Find the nurse to delete
    const nurse = await User.findOne({
      _id: nurseId,
      role: "nurse",
      hospitalId: admin.hospitalId,
    });

    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    // Unassign all patients from this nurse
    await Patient.updateMany(
      { assignedNurse: nurseId },
      { $unset: { assignedNurse: 1 } }
    );

    // Delete the nurse
    await User.findByIdAndDelete(nurseId);

    // Emit socket events
    getIO().emit("nurse-deleted", {
      hospitalId: admin.hospitalId,
      nurseId: nurseId,
    });

    getIO().emit("assignment-updated", {
      hospitalId: admin.hospitalId,
    });

    res.json({ message: "Nurse deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;