import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import { z } from "zod";

import TrackingSettings from "./tracking.model.js";

import {
  encryptToken
} from "./tracking.crypto.js";

import {
  requireAdmin
} from "../../middleware/auth.middleware.js";

const router = express.Router();

const schema = z.object({
  pixelId: z.string().regex(/^(|\d{5,30})$/),

  pixelEnabled: z.boolean(),

  capiEnabled: z.boolean(),

  accessToken: z.string().trim().max(3000).optional(),

  clearToken: z.boolean().optional(),

  testEventCode: z.string().trim().max(100),

  events: z.object({
    PageView: z.boolean(),
    ViewContent: z.boolean(),
    AddToCart: z.boolean(),
    InitiateCheckout: z.boolean(),
    Purchase: z.boolean()
  }).strict()

}).strict();

async function load() {
  return await TrackingSettings.findOne({
    key: "meta"
  }).select("+encryptedToken")
    || new TrackingSettings({ key: "meta" });
}

function publicData(doc) {
  return {
    pixelId: doc.pixelId,
    pixelEnabled: doc.pixelEnabled,
    events: doc.events
  };
}

function adminData(doc) {
  return {
    ...publicData(doc),
    capiEnabled: doc.capiEnabled,
    testEventCode: doc.testEventCode,
    tokenConfigured: Boolean(doc.encryptedToken)
  };
}

router.get("/public", async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const doc = await load();

    res.json({
      success: true,
      tracking: publicData(doc)
    });

  } catch (error) {
    next(error);
  }
});

router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const doc = await load();

    res.json({
      success: true,
      tracking: adminData(doc)
    });

  } catch (error) {
    next(error);
  }
});

router.put("/admin", requireAdmin, async (req, res, next) => {
  try {
    const allowed =
      process.env.FRONTEND_URL || "http://localhost:5173";

    if (!isAllowedOrigin(req.get("origin"))) {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed"
      });
    }

    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid tracking configuration"
      });
    }

    const input = parsed.data;
    const doc = await load();

    doc.pixelId = input.pixelId;
    doc.pixelEnabled = input.pixelEnabled;
    doc.capiEnabled = input.capiEnabled;
    doc.testEventCode = input.testEventCode;
    doc.events = input.events;

    if (input.clearToken) {
      doc.encryptedToken = "";
    } else if (input.accessToken) {
      doc.encryptedToken = encryptToken(input.accessToken);
    }

    if ((doc.pixelEnabled || doc.capiEnabled) && !doc.pixelId) {
      return res.status(400).json({
        success: false,
        message: "Pixel ID is required"
      });
    }

    if (doc.capiEnabled && !doc.encryptedToken) {
      return res.status(400).json({
        success: false,
        message: "CAPI Access Token is required"
      });
    }

    await doc.save();

    res.json({
      success: true,
      message: "Tracking settings saved",
      tracking: adminData(doc)
    });

  } catch (error) {
    next(error);
  }
});

export default router;
