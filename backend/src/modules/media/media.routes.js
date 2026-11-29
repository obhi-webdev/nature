import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import multer from "multer";
import sharp from "sharp";
import ImageKit, { toFile } from "@imagekit/nodejs";
import { randomUUID } from "node:crypto";
import rateLimit from "express-rate-limit";

import Media from "./media.model.js";
import { requireAdmin } from "../../middleware/auth.middleware.js";

const router = express.Router();

const categories = [
  "product",
  "gallery",
  "banner",
  "review",
  "logo",
  "favicon",
  "general"
];

router.use(requireAdmin);

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");

  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin =
      process.env.FRONTEND_URL || "http://localhost:5173";

    if (!isAllowedOrigin(req.get("origin"))) {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed",
      });
    }
  }

  next();
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 2,
    parts: 4,
  },

  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowed.includes(file.mimetype)) {
      const error = new Error("Unsupported image type");
      error.statusCode = 400;
      return cb(error);
    }

    cb(null, true);
  },
});

const getClient = () => {
  if (!process.env.IMAGEKIT_PRIVATE_KEY) {
    const error = new Error("ImageKit is not configured");
    error.statusCode = 503;
    throw error;
  }

  return new ImageKit({
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    timeout: 30000,
    maxRetries: 0,
  });
};

// ImageKit configuration status
router.get("/status", (req, res) => {
  res.json({
    success: true,
    configured: Boolean(
      process.env.IMAGEKIT_PRIVATE_KEY &&
      process.env.IMAGEKIT_URL_ENDPOINT
    ),
  });
});

// Media library
router.get("/", async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.category) {
      if (!categories.includes(req.query.category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid media category",
        });
      }

      filter.category = req.query.category;
    }

    const media = await Media.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .select("-uploadedBy -__v");

    res.json({
      success: true,
      media,
    });
  } catch (error) {
    next(error);
  }
});

// Secure image upload
router.post(
  "/upload",
  uploadLimiter,
  upload.single("image"),
  async (req, res, next) => {
    let uploaded;
    let client;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Image is required",
        });
      }

      const category = req.body.category || "general";

      if (!categories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid media category",
        });
      }

      let optimized;

      try {
        const image = sharp(req.file.buffer, {
          limitInputPixels: 25000000,
        });

        const metadata = await image.metadata();

        if (!["jpeg", "png", "webp"].includes(metadata.format)) {
          throw new Error("Invalid image format");
        }

        optimized = await image
          .rotate()
          .resize({
            width: category === "favicon" ? 512 : 2400,
            height: category === "favicon" ? 512 : 2400,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer({ resolveWithObject: true });

      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid or damaged image",
        });
      }

      client = getClient();

      const fileName = `${randomUUID()}.webp`;

      uploaded = await client.files.upload({
        file: await toFile(optimized.data, fileName),
        fileName,
        folder: `/arisha-natural/${category}`,
        useUniqueFileName: true,
      });

      const media = await Media.create({
        fileId: uploaded.fileId,
        url: uploaded.url,
        name: uploaded.name || fileName,
        category,
        width: optimized.info.width,
        height: optimized.info.height,
        size: optimized.data.length,
        uploadedBy: req.admin._id,
      });

      res.status(201).json({
        success: true,
        message: "Image uploaded successfully",
        media,
      });

    } catch (error) {
      if (uploaded?.fileId && client) {
        try {
          await client.files.delete(uploaded.fileId);
        } catch {
          console.error("Media cleanup failed");
        }
      }

      if (error.statusCode === 503) {
        return next(error);
      }

      console.error("Media upload failed:", error.name);

      res.status(502).json({
        success: false,
        message: "Image upload failed",
      });
    }
  }
);

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Maximum image size is 5 MB"
          : "Invalid upload request",
    });
  }

  next(error);
});

export default router;
