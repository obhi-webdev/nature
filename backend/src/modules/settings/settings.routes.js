import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";

import WebsiteSettings from "./settings.model.js";
import { settingsSchema } from "./settings.validation.js";

import {
  getSettings,
  publicSettings
} from "./settings.service.js";

import {
  requireAdmin
} from "../../middleware/auth.middleware.js";

const router = express.Router();

const requireOrigin = (req, res, next) => {
  const allowed =
    process.env.FRONTEND_URL ||
    "http://localhost:5173";

  if (!isAllowedOrigin(req.get("origin"))) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed",
    });
  }

  next();
};

router.get("/public", async (req, res, next) => {
  try {
    const settings = await getSettings();

    res.json({
      success: true,
      settings: publicSettings(settings),
    });

  } catch (error) {
    next(error);
  }
});

router.get(
  "/admin",
  requireAdmin,
  async (req, res, next) => {

    try {
      res.set("Cache-Control", "no-store");

      const settings = await getSettings();

      res.json({
        success: true,
        settings: publicSettings(settings),
      });

    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/admin",
  requireOrigin,
  requireAdmin,
  async (req, res, next) => {

    try {
      const parsed = settingsSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid website settings",
          errors: parsed.error.issues.map(issue => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
      }

      const settings = await WebsiteSettings.findOneAndUpdate(
        { key: "website" },
        {
          $set: parsed.data,
          $setOnInsert: { key: "website" },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      res.json({
        success: true,
        message: "Settings updated successfully",
        settings: publicSettings(settings),
      });

    } catch (error) {
      next(error);
    }
  }
);

export default router;
