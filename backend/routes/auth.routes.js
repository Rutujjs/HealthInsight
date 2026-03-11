const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth.middleware");



const router = express.Router();

/**
 * ================================
 * ADMIN SELF REGISTRATION
 * ================================
 */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ STRING hospitalId
    const hospitalId = email.split("@")[0].toUpperCase() + "_HOSPITAL";

    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
      hospitalId,
    });

    res.status(201).json({
      message: "Admin registered successfully",
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

/**
 * ================================
 * LOGIN (ADMIN / NURSE)
 * ================================
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    
    // 1️⃣ Validate
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    // 2️⃣ Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3️⃣ Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 4️⃣ Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    if (user.role === "nurse") {
    user.isActive = true;
    await user.save();
  }


    // 5️⃣ Send response
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        hospitalId: user.hospitalId,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

router.post("/logout", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (user && user.role === "nurse") {
      user.isActive = false;
      await user.save();
    }

    res.json({ message: "Logged out" });
  } catch (err) {
    console.error("LOGOUT ERROR:", err);
    res.status(500).json({ message: "Logout failed" });
  }
});


module.exports = router;