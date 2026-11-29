import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import express from "express";
import Product from "./product.model.js";
import { productSchema } from "./product.validation.js";
import { requireAdmin } from "../../middleware/auth.middleware.js";

const router = express.Router();

const requireOrigin = (req, res, next) => {
  const allowedOrigin =
    process.env.FRONTEND_URL || "http://localhost:5173";

  if (!isAllowedOrigin(req.get("origin"))) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed",
    });
  }

  next();
};

// Public landing page product
router.get("/public", async (req, res, next) => {
  try {
    const product = await Product.findOne({
      key: "main",
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product unavailable",
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
});

// Admin product information
router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const product = await Product.findOne({
      key: "main",
    });

    res.json({
      success: true,
      product,
    });

  } catch (error) {
    next(error);
  }
});

// Update landing page product
router.put(
  "/admin",
  requireOrigin,
  requireAdmin,
  async (req, res, next) => {
    try {
      const parsed = productSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid product information",
          errors: parsed.error.issues.map(issue => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
      }

      let product = await Product.findOne({
        key: "main",
      });

      if (!product) {
        product = new Product({
          key: "main",
          name: "Arisha Natural Product",
          regularPrice: 0,
          salePrice: 0,
        });
      }

      product.set(parsed.data);

      if (product.salePrice > product.regularPrice) {
        return res.status(400).json({
          success: false,
          message: "Sale price cannot exceed regular price",
        });
      }

      if (product.minQuantity > product.maxQuantity) {
        return res.status(400).json({
          success: false,
          message: "Invalid order quantity limits",
        });
      }

      if (
        product.isActive &&
        (product.salePrice <= 0 || !product.mainImage)
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid price and main image required before publishing",
        });
      }

      await product.save();

      res.json({
        success: true,
        message: "Product updated successfully",
        product,
      });

    } catch (error) {
      next(error);
    }
  }
);

export default router;
