const crypto = require("crypto");

const getImageKitAuth = async (req, res) => {
  try {
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

    if (!publicKey || !privateKey) {
      return res.status(500).json({
        success: false,
        message: "ImageKit keys are missing in environment variables",
      });
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 60 * 30; // 30 minutes
    const signature = crypto
      .createHmac("sha1", privateKey)
      .update(token + expire)
      .digest("hex");

    return res.status(200).json({
      success: true,
      token,
      expire,
      signature,
      publicKey,
    });
  } catch (error) {
    console.error("ImageKit auth error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to generate ImageKit auth parameters",
    });
  }
};

module.exports = { getImageKitAuth };