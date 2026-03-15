const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ejs = require("ejs");
const path = require("path");
const nodemailer = require("nodemailer");
const bodyParser = require("body-parser");

require("dotenv").config();

const emailConfig = {
  user: process.env.EMAIL_USER,
  pass: process.env.EMAIL_PASS,
  host: process.env.EMAIL_HOST,
  port: 465,
};
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

exports.forgotpass = async function (req, res) {
  const email = req.email;
  console.log("Abc====", req);
  console.log("Abc====", req.email);
  console.log("Abc====", req.otp);
  let otp = req.otp;

  try {
    const mailOptions = {
      from: `"Investa Support" <${emailConfig.user}>`,
      to: email,
      subject: `Your Investa OTP Code:  ${otp}`,
      text: `Hi,


---

      `,
      html: `
<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Your Investa OTP</title>

<style>
body{
  margin:0;
  padding:0;
  background:#f4f6f8;
  font-family: Arial, Helvetica, sans-serif;
}

.container{
  max-width:600px;
  margin:auto;
  background:#ffffff;
  padding:40px 30px;
  border-radius:8px;
  text-align:center;
  box-shadow:0 2px 10px rgba(0,0,0,0.05);
}

.logo{
  font-size:26px;
  font-weight:bold;
  color:#6c5ce7;
  margin-bottom:10px;
}

.title{
  font-size:20px;
  font-weight:bold;
  margin-bottom:25px;
}

.otp-box{
  font-size:40px;
  font-weight:bold;
  letter-spacing:8px;
  background:#f1f3f7;
  padding:15px 25px;
  border-radius:8px;
  display:inline-block;
  margin:20px 0;
}

.text{
  font-size:14px;
  color:#555;
  line-height:1.6;
}

.footer{
  margin-top:30px;
  font-size:12px;
  color:#999;
}
</style>
</head>

<body>

<div class="container">

<div class="logo">Investa</div>

<div class="title">
Your Investa OTP
</div>

<div class="text">
Use the verification code below to reset your password.
</div>

<div class="otp-box">
${otp}
</div>

<div class="text">
This OTP is valid for a limited time.  
Do not share this code with anyone for security reasons.
</div>

<div class="footer">
© ${new Date().getFullYear()} Investa. All rights reserved.
</div>

</div>

</body>
</html>
`,
    };

    await transporter.sendMail(mailOptions);
    console.log("Email sent!");
    return "Email sent successfully!";
  } catch (error) {
    console.error("Error sending email:", error);
    res.status(500).send("Error sending email");
  }
};
