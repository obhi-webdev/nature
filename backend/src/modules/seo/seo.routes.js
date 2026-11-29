import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import { z } from "zod";

import SEOSettings from "./seo.model.js";

import {
  requireAdmin
} from "../../middleware/auth.middleware.js";

const router = express.Router();

const httpsUrl = z.string().max(2000).refine(value => {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password;
  } catch {
    return false;
  }
}, "Valid HTTPS URL required");

const schema = z.object({
  title: z.string().max(200),
  description: z.string().max(500),
  keywords: z.string().max(500),

  canonicalUrl: httpsUrl,

  ogTitle: z.string().max(200),
  ogDescription: z.string().max(500),
  ogImage: httpsUrl,

  indexEnabled: z.boolean(),
  followEnabled: z.boolean(),
  structuredDataEnabled: z.boolean()

}).strict();

export async function getSEO() {
  return await SEOSettings.findOne({
    key: "website"
  }) || new SEOSettings({ key: "website" });
}

function serialize(doc) {
  return {
    title: doc.title,
    description: doc.description,
    keywords: doc.keywords,
    canonicalUrl: doc.canonicalUrl,
    ogTitle: doc.ogTitle,
    ogDescription: doc.ogDescription,
    ogImage: doc.ogImage,
    indexEnabled: doc.indexEnabled,
    followEnabled: doc.followEnabled,
    structuredDataEnabled: doc.structuredDataEnabled
  };
}

router.get("/public", async (req, res, next) => {
  try {
    res.json({
      success: true,
      seo: serialize(await getSEO())
    });
  } catch (error) {
    next(error);
  }
});

router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    res.json({
      success: true,
      seo: serialize(await getSEO())
    });

  } catch (error) {
    next(error);
  }
});

router.put("/admin", requireAdmin, async (req, res, next) => {
  try {
    const allowed =
      process.env.FRONTEND_URL ||
      "http://localhost:5173";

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
        message: "Invalid SEO settings",
        errors: parsed.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    if (
      parsed.data.indexEnabled &&
      !parsed.data.canonicalUrl
    ) {
      return res.status(400).json({
        success: false,
        message: "Canonical URL required before enabling indexing"
      });
    }

    const doc = await SEOSettings.findOneAndUpdate(
      { key: "website" },
      { $set: parsed.data },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: "SEO settings saved successfully",
      seo: serialize(doc)
    });

  } catch (error) {
    next(error);
  }
});

export default router;
