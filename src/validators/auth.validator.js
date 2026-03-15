const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


const validateInternationalPhone = (phone) => {
  const cleanPhone = phone.replace(/\s+/g, "").trim();

  const rules = [
    /^\+923\d{9}$/,       // Pakistan
    /^\+1\d{10}$/,        // USA
    /^\+44\d{10}$/,       // UK
    /^\+9715\d{8}$/,      // UAE
    /^\+91[6-9]\d{9}$/,   // India
    /^\+9665\d{8}$/       // Saudi
  ];

  return rules.some((regex) => regex.test(cleanPhone));
};


const registerValidator = (req) => {
  const { name, email, phone, password, confirmPassword, role } = req.body;
  const errors = [];
  if (!name || name.trim().length < 2) errors.push("Name is required");
  if (!email || !emailRegex.test(email)) errors.push("Valid email is required");
  if (!phone || !validateInternationalPhone(phone)) { errors.push("Valid phone number is required");}
  if (!password || password.length < 6) errors.push("Password min length is 6");
  if (password !== confirmPassword) errors.push("Passwords do not match");
  if (role && !["user", "admin"].includes(role)) errors.push("Invalid role");
  return errors;
};

const loginValidator = (req) => {
  const { email, password } = req.body;
  const errors = [];
  if (!email || !emailRegex.test(email)) errors.push("Valid email is required");
  if (!password) errors.push("Password is required");
  return errors;
};

module.exports = { registerValidator, loginValidator };
