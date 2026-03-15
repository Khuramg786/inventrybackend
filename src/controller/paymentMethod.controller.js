const PaymentMethod = require("../models/PaymentMethod");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/apiResponse");

const listActivePaymentMethods = asyncHandler(async (req, res) => {
  const methods = await PaymentMethod.find({ isActive: true }).sort({ createdAt: 1 });
  return ok(res, "Payment methods fetched", { methods });
});

const listAllPaymentMethods = asyncHandler(async (req, res) => {
  const methods = await PaymentMethod.find().sort({ createdAt: -1 });
  return ok(res, "Payment methods fetched", { methods });
});

const createPaymentMethod = asyncHandler(async (req, res) => {
  const method = await PaymentMethod.create(req.body);
  return created(res, "Payment method created", { method });
});

const updatePaymentMethod = asyncHandler(async (req, res) => {
  const method = await PaymentMethod.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );
  if (!method) throw new AppError("Payment method not found", 404);
  return ok(res, "Payment method updated", { method });
});

const deletePaymentMethod = asyncHandler(async (req, res) => {
  const method = await PaymentMethod.findByIdAndDelete(req.params.id);
  if (!method) throw new AppError("Payment method not found", 404);
  return ok(res, "Payment method deleted", { method });
});

const togglePaymentMethod = asyncHandler(async (req, res) => {
  const method = await PaymentMethod.findById(req.params.id);
  if (!method) throw new AppError("Payment method not found", 404);
  method.isActive = !method.isActive;
  await method.save();
  return ok(res, "Payment method toggled", { method });
});

module.exports = { 
  listActivePaymentMethods, 
  listAllPaymentMethods,
  createPaymentMethod, 
  updatePaymentMethod,
  deletePaymentMethod,
  togglePaymentMethod
};
