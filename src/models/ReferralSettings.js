const mongoose = require("mongoose");

const levelSchema = new mongoose.Schema(
  {
    level: { type: Number, required: true, min: 1, max: 10 },
    depositCommission: { type: Number, required: true, min: 0 },
    investmentCommission: { type: Number, required: true, min: 0 },
    dailyEarning: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const referralSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true, index: true },

    // for exactly 10 levels 
    levels: {
      type: [levelSchema],
      required: true,
      validate: {
        validator: function (arr) {
          if (!Array.isArray(arr)) return false;
          if (arr.length !== 10) return false;

          const levels = arr.map((x) => x.level);
          const uniq = new Set(levels);
          if (uniq.size !== 10) return false;

          // must contain levels 1..10
          for (let i = 1; i <= 10; i++) {
            if (!uniq.has(i)) return false;
          }
          return true;
        },
        message: "levels must contain exactly 10 unique entries with level 1..10",
      },
    },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ReferralSettings", referralSettingsSchema);