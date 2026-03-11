const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: { type: String, required: true, unique: true },

    password: { type: String, required: true },

    role: {
      type: String,
      enum: ["super_admin", "admin", "nurse"],
      required: true,
    },

    isActive: { type: Boolean, default: false },

    hospitalId: {
      type: String,
      required: function () {
        return this.role !== "super_admin";
      },
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
