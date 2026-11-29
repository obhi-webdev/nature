import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Admin from "../modules/auth/admin.model.js";

export const requireAdmin = async (req, res, next) => {
  const token = req.cookies?.arisha_admin_token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "arisha-natural",
      audience: "arisha-admin",
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session",
    });
  }

  if (!mongoose.isValidObjectId(decoded.sub)) {
    return res.status(401).json({
      success: false,
      message: "Invalid session",
    });
  }

  try {
    const admin = await Admin.findById(decoded.sub);

    if (
      !admin ||
      !admin.isActive ||
      admin.tokenVersion !== decoded.ver
    ) {
      return res.status(401).json({
        success: false,
        message: "Session revoked",
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    next(error);
  }
};
