const mongoose = require("mongoose");

const rankSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: Number, required: true, unique: true }, // Rank level (1, 2, 3, etc.)
    requiredInvestment: { type: Number, required: true, min: 0 }, // Min investment to achieve this rank
    monthlySalary: { type: Number, required: true, min: 0 }, // Monthly salary amount
    bonus: { type: Number, default: 0, min: 0 }, // One-time bonus when achieving rank
    referralRequirement: { type: Number, default: 0, min: 0 }, // Required number of referrals
    teamInvestmentRequirement: { type: Number, default: 0, min: 0 }, // Required team investment
    isActive: { type: Boolean, default: true },
    description: { type: String, trim: true, default: "" },
    benefits: [{ type: String, trim: true }], // Array of benefits
  },
  { timestamps: true },
);

// Index for sorting by level
rankSchema.index({ level: 1 });

module.exports = mongoose.model("Rank", rankSchema);
