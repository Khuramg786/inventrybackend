const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER?.trim(),
    pass: process.env.EMAIL_PASS?.trim(),
  },
});

const sendEmail = async ({ to, subject, text, html }) => {
  console.log("=== sendEmail called ===");
  console.log("EMAIL_USER:", process.env.EMAIL_USER?.trim());
  console.log("EMAIL_PASS length:", process.env.EMAIL_PASS?.trim()?.length);

  const mailOptions = {
    from: `"${process.env.APP_NAME || "Investa"}" <${process.env.EMAIL_USER?.trim()}>`,
    to,
    subject,
    text,
    html,
  };

  return transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
