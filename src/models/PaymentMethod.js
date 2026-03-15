const mongoose = require("mongoose");

const paymentMethodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["crypto", "bank", "wallet", "other"], default: "crypto" },
    minAmount: { type: Number, default: 0 },
    maxAmount: { type: Number, default: 0 },
    walletAddress: { type: String, trim: true, default: "" },
    accountNumber: { type: String, trim: true, default: "" },
    accountName: { type: String, trim: true, default: "" },
    bankName: { type: String, trim: true, default: "" },
    instructions: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PaymentMethod", paymentMethodSchema);
