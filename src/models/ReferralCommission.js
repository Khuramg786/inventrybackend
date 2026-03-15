const mongoose = require("mongoose");

const referralCommissionSchema = new mongoose.Schema(
  {
    sourceUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    beneficiaryUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    commissionType: {
      type: String,
      enum: ["DEPOSIT", "INVESTMENT", "DAILY_EARNING"],
      required: true,
      index: true,
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    percent: {
      type: Number,
      required: true,
      min: 0,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    referenceModel: {
      type: String,
      enum: ["Deposit", "Investment", "InvestmentProfit"],
      required: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

referralCommissionSchema.index(
  {
    sourceUser: 1,
    beneficiaryUser: 1,
    level: 1,
    commissionType: 1,
    referenceId: 1,
    referenceModel: 1,
  },
  { unique: true }
);

module.exports = mongoose.model("ReferralCommission", referralCommissionSchema);