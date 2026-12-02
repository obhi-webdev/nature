import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import { z } from "zod";

import LandingContent from "./landing.model.js";
import { requireAdmin } from "../../middleware/auth.middleware.js";

const router = express.Router();

const image = z.string().max(2000).refine(value => {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Valid HTTPS image URL required");


// ARISHA_BENEFITS_MEDIA_V3
const benefitsVideoUrl = z.string().max(2000).refine(
  value => {
    if (!value) return true;

    try {
      const url = new URL(value);

      if (url.protocol !== "https:") return false;

      const host = url.hostname.toLowerCase();

      const youtubeHosts = new Set([
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "youtube-nocookie.com",
        "www.youtube-nocookie.com",
      ]);

      if (youtubeHosts.has(host)) {
        const parts = url.pathname.split("/").filter(Boolean);

        const id = host === "youtu.be"
          ? parts[0]
          : url.searchParams.get("v") ||
            (["embed", "shorts", "live"].includes(parts[0])
              ? parts[1]
              : "");

        return /^[A-Za-z0-9_-]{11}$/.test(id || "");
      }

      return /\.(mp4|webm)$/i.test(url.pathname);
    } catch {
      return false;
    }
  },
  "Use a valid HTTPS YouTube, MP4 or WebM URL"
);

const item = z.object({
  title: z.string().max(200),
  text: z.string().max(5000),
  image,
}).strict();

const section = z.object({
  type: z.enum(["content", "reviews", "faq", "cta"]),
  title: z.string().max(200),
  description: z.string().max(5000),
  image,
  enabled: z.boolean(),
  items: z.array(item).max(30),
}).strict();

const schema = z.object({
  heroHeading: z.string().max(200),
  heroSubheading: z.string().max(2000),
  heroImage: image,
  benefitsMediaType: z.enum([
    "none", "image", "video"
  ]),
  benefitsMediaImage: image,
  benefitsMediaVideoUrl: benefitsVideoUrl,
  galleryHeading: z.string().max(200),
  benefitsHeading: z.string().max(200),
  showGallery: z.boolean(),
  showBenefits: z.boolean(),
  sections: z.array(section).max(20),
}).strict();

async function getContent() {
  return await LandingContent.findOne({ key: "main" })
    || new LandingContent({ key: "main" });
}

function serialize(doc) {
  return {
    heroHeading: doc.heroHeading,
    heroSubheading: doc.heroSubheading,
    heroImage: doc.heroImage || "",
    benefitsMediaType: doc.benefitsMediaType || "none",
    benefitsMediaImage: doc.benefitsMediaImage || "",
    benefitsMediaVideoUrl: doc.benefitsMediaVideoUrl || "",
    galleryHeading: doc.galleryHeading,
    benefitsHeading: doc.benefitsHeading,
    showGallery: doc.showGallery,
    showBenefits: doc.showBenefits,
    sections: doc.sections.map(section => ({
      type: section.type,
      title: section.title,
      description: section.description,
      image: section.image,
      enabled: section.enabled,
      items: section.items.map(item => ({
        title: item.title,
        text: item.text,
        image: item.image,
      })),
    })),
  };
}

router.get("/public", async (req, res, next) => {
  try {
    const content = serialize(await getContent());

    content.sections = content.sections.filter(
      section => section.enabled
    );

    res.json({ success: true, content });
  } catch (error) {
    next(error);
  }
});

router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    res.json({
      success: true,
      content: serialize(await getContent()),
    });
  } catch (error) {
    next(error);
  }
});

router.put("/admin", requireAdmin, async (req, res, next) => {
  try {
    const origin = process.env.FRONTEND_URL
      || "http://localhost:5173";

    if (!isAllowedOrigin(req.get("origin"))) {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed",
      });
    }

    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid landing page content",
        errors: parsed.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const content = await LandingContent.findOneAndUpdate(
      { key: "main" },
      { $set: parsed.data },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: "Landing page saved successfully",
      content: serialize(content),
    });

  } catch (error) {
    next(error);
  }
});

export default router;
