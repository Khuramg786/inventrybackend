const Rank = require("../models/Rank");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { ok, created } = require("../utils/apiResponse");

// Get all ranks (for admin)
const listRanks = asyncHandler(async (req, res) => {
  const ranks = await Rank.find().sort({ level: 1 });
  return ok(res, "Ranks fetched", { ranks });
});

// Get active ranks only (for users)
const listActiveRanks = asyncHandler(async (req, res) => {
  const ranks = await Rank.find({ isActive: true }).sort({ level: 1 });
  return ok(res, "Active ranks fetched", { ranks });
});

// Get single rank
const getRankById = asyncHandler(async (req, res) => {
  const rank = await Rank.findById(req.params.id);
  if (!rank) throw new AppError("Rank not found", 404);
  return ok(res, "Rank fetched", { rank });
});

// Create new rank
const createRank = asyncHandler(async (req, res) => {
  const { 
    name, 
    level, 
    requiredInvestment, 
    monthlySalary, 
    bonus = 0,
    referralRequirement = 0,
    teamInvestmentRequirement = 0,
    isActive = true,
    description = "",
    benefits = []
  } = req.body;

  // Validate required fields
  if (!name || !level || requiredInvestment === undefined || monthlySalary === undefined) {
    throw new AppError("Name, level, requiredInvestment, and monthlySalary are required", 400);
  }

  // Check if level already exists
  const existingLevel = await Rank.findOne({ level: Number(level) });
  if (existingLevel) {
    throw new AppError(`Rank level ${level} already exists`, 409);
  }

  const rank = await Rank.create({
    name: String(name).trim(),
    level: Number(level),
    requiredInvestment: Number(requiredInvestment),
    monthlySalary: Number(monthlySalary),
    bonus: Number(bonus),
    referralRequirement: Number(referralRequirement),
    teamInvestmentRequirement: Number(teamInvestmentRequirement),
    isActive: Boolean(isActive),
    description: String(description).trim(),
    benefits: Array.isArray(benefits) ? benefits : []
  });

  return created(res, "Rank created successfully", { rank });
});

// Update rank
const updateRank = asyncHandler(async (req, res) => {
  const rank = await Rank.findById(req.params.id);
  if (!rank) throw new AppError("Rank not found", 404);

  const updates = req.body;
  
  // If level is being updated, check for conflicts
  if (updates.level && updates.level !== rank.level) {
    const existingLevel = await Rank.findOne({ level: Number(updates.level) });
    if (existingLevel && existingLevel._id.toString() !== rank._id.toString()) {
      throw new AppError(`Rank level ${updates.level} already exists`, 409);
    }
  }

  // Apply updates
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined) {
      if (key === "benefits") {
        rank[key] = Array.isArray(updates[key]) ? updates[key] : rank[key];
      } else if (["level", "requiredInvestment", "monthlySalary", "bonus", "referralRequirement", "teamInvestmentRequirement"].includes(key)) {
        rank[key] = Number(updates[key]);
      } else if (key === "isActive") {
        rank[key] = Boolean(updates[key]);
      } else {
        rank[key] = updates[key];
      }
    }
  });

  await rank.save();
  return ok(res, "Rank updated successfully", { rank });
});

// Toggle rank active status
const toggleRankStatus = asyncHandler(async (req, res) => {
  const rank = await Rank.findById(req.params.id);
  if (!rank) throw new AppError("Rank not found", 404);
  
  rank.isActive = !rank.isActive;
  await rank.save();
  
  return ok(res, `Rank is now ${rank.isActive ? "active" : "inactive"}`, { rank });
});

// Delete rank
const deleteRank = asyncHandler(async (req, res) => {
  const rank = await Rank.findById(req.params.id);
  if (!rank) throw new AppError("Rank not found", 404);
  
  await rank.deleteOne();
  return ok(res, "Rank deleted successfully", { rank });
});

// Get user's current rank and progress
const getUserRankProgress = asyncHandler(async (req, res) => {
  const user = req.user;
  
  // Find current rank based on user's total investment
  const ranks = await Rank.find({ isActive: true }).sort({ level: 1 });
  
  let currentRank = null;
  let nextRank = null;
  
  for (let i = 0; i < ranks.length; i++) {
    if (user.totalInvested >= ranks[i].requiredInvestment) {
      currentRank = ranks[i];
      nextRank = ranks[i + 1] || null;
    } else {
      if (!nextRank) nextRank = ranks[i];
      break;
    }
  }
  
  // Calculate progress to next rank
  let progress = 0;
  if (nextRank) {
    const range = nextRank.requiredInvestment - (currentRank?.requiredInvestment || 0);
    const invested = user.totalInvested - (currentRank?.requiredInvestment || 0);
    progress = Math.min(100, Math.max(0, (invested / range) * 100));
  } else if (currentRank) {
    progress = 100; // Max rank achieved
  }
  
  return ok(res, "Rank progress fetched", {
    currentRank,
    nextRank,
    progress: Math.round(progress),
    totalInvested: user.totalInvested,
    referrals: user.referrals?.length || 0
  });
});

module.exports = {
  listRanks,
  listActiveRanks,
  getRankById,
  createRank,
  updateRank,
  toggleRankStatus,
  deleteRank,
  getUserRankProgress
};
