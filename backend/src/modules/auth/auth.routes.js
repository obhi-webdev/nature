import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import Admin from "./admin.model.js";
import { requireAdmin } from "../../middleware/auth.middleware.js";

const router = express.Router();

const cookieName = "arisha_admin_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

const allowedOrigin =
  process.env.FRONTEND_URL || "http://localhost:5173";

router.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.get("origin");

    if (!isAllowedOrigin(origin)) {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed",
      });
    }
  }

  res.set("Cache-Control", "no-store");
  next();
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const safeAdmin = (admin) => ({
  id: admin._id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login information",
      });
    }

    const { email, password } = parsed.data;

    const admin = await Admin.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (
      !admin ||
      !admin.isActive ||
      !(await bcrypt.compare(password, admin.password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { ver: admin.tokenVersion },
      process.env.JWT_SECRET,
      {
        subject: admin._id.toString(),
        expiresIn: "1d",
        algorithm: "HS256",
        issuer: "arisha-natural",
        audience: "arisha-admin",
      }
    );

    admin.lastLogin = new Date();
    await admin.save();

    res.cookie(cookieName, token, {
      ...cookieOptions,
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      message: "Login successful",
      admin: safeAdmin(admin),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAdmin, (req, res) => {
  res.json({
    success: true,
    admin: safeAdmin(req.admin),
  });
});

router.post("/logout", requireAdmin, async (req, res, next) => {
  try {
    await Admin.updateOne(
      { _id: req.admin._id },
      { $inc: { tokenVersion: 1 } }
    );

    res.clearCookie(cookieName, cookieOptions);

    res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
