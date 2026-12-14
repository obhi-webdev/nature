import { getAllowedOrigins } from "./utils/allowedOrigin.js";
import productionSEORoutes from "./modules/seo/seo.production.js";
import seoRoutes from "./modules/seo/seo.routes.js";
import trackingRoutes from "./modules/tracking/tracking.routes.js";
import landingRoutes from "./modules/landing/landing.routes.js";
import settingsRoutes from "./modules/settings/settings.routes.js";
import orderRoutes from "./modules/orders/order.routes.js";
import mediaRoutes from "./modules/media/media.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import express from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import {
  notFound,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();

// ARISHA_VERCEL_TRUST_PROXY_V1
// Trust only the nearest proxy hop in Vercel.
// Avoid trusting all X-Forwarded-For entries.
if (process.env.VERCEL === "1") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");

// ARISHA_HTTP_COMPRESSION_V1
app.use(
  compression({
    level: 6,
    threshold: 1024,

    filter: (req, res) => {

      // Do not compress API responses containing
      // authentication or customer information.
      if (
        req.path === "/api" ||
        req.path.startsWith("/api/")
      ) {
        return false;
      }

      return compression.filter(req, res);
    },
  })
);


// ARISHA_SECURE_CSP_V1
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],

        scriptSrc: [
          "'self'",
          "https://connect.facebook.net",
        ],

        scriptSrcAttr: ["'none'"],

        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://ik.imagekit.io",
          "https://www.facebook.com",
        ],

        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],

        fontSrc: [
          "'self'",
          "data:",
          "https://fonts.gstatic.com",
        ],

        connectSrc: [
          "'self'",
          "https://www.facebook.com",
          "https://connect.facebook.net",
        ],

        objectSrc: ["'none'"],
        frameSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],

        upgradeInsecureRequests:
          process.env.NODE_ENV === "production"
            ? []
            : null,
      },
    },

    referrerPolicy: {
      policy: "strict-origin-when-cross-origin",
    },
  })
);

app.use(
  cors({
    origin: getAllowedOrigins(),
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// ARISHA_API_CACHE_PROTECTION
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});


app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Arisha Natural API",
  });
});

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.json({
    success: true,
    service: "Arisha Natural Backend",
    status: "running",
    database: connected ? "connected" : "disconnected",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/ready", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,
    database: connected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/products", productRoutes);

app.use("/api/media", mediaRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/settings", settingsRoutes);

app.use("/api/landing", landingRoutes);

app.use("/api/tracking", trackingRoutes);

app.use("/api/seo", seoRoutes);

app.use(productionSEORoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
