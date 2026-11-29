import { isAllowedOrigin } from "../../utils/allowedOrigin.js";
import {
  sendPurchaseEvent,
  purchaseEventId
} from "../tracking/tracking.service.js";
import { getSettings, getDeliveryZones } from "../settings/settings.service.js";
import express from "express";
import mongoose from "mongoose";
import { randomBytes, createHash } from "node:crypto";
import rateLimit from "express-rate-limit";

import Order from "./order.model.js";
import Product from "../products/product.model.js";

import {
  orderSchema,
  orderUpdateSchema,
} from "./order.validation.js";

import {
  requireAdmin,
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

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/delivery-rates", async (req, res, next) => {
  try {
    const settings = await getSettings();

    res.json({
      success: true,
      zones: getDeliveryZones(settings)
        .filter(zone => zone.enabled),

      rates: Object.fromEntries(
        getDeliveryZones(settings)
          .filter(zone => zone.enabled)
          .map(zone => [zone.id, zone.charge])
      ),
      paymentMethod: settings.codEnabled ? "cod" : null,
      codEnabled: settings.codEnabled,
    });

  } catch (error) {
    next(error);
  }
});

// ARISHA_ORDER_IDEMPOTENCY_V1

let idempotencyIndexPromise;

function ensureIdempotencyIndex() {
  if (!idempotencyIndexPromise) {
    idempotencyIndexPromise = Order.collection.createIndex(
      { idempotencyKey: 1 },
      {
        name: "unique_order_idempotency",
        unique: true,
        partialFilterExpression: {
          idempotencyKey: { $type: "string" },
        },
      }
    ).catch(error => {
      idempotencyIndexPromise = undefined;
      throw error;
    });
  }

  return idempotencyIndexPromise;
}

function findIdempotentOrder(key, session = null) {
  const query = Order.findOne({
    idempotencyKey: key,
  }).select("+requestHash");

  if (session) query.session(session);

  return query;
}

function sendOrderResponse(res, order, hash, replayed) {
  if (order.requestHash !== hash) {
    return res.status(409).json({
      success: false,
      message: "Idempotency key already used for a different order",
    });
  }

  res.set("Cache-Control", "no-store");

  return res.status(replayed ? 200 : 201).json({
    success: true,
    replayed,
    message: replayed
      ? "Existing order recovered"
      : "Order placed successfully",
    order: {
      orderId: order.orderId,
      eventId: purchaseEventId(order.orderId),
      productId: String(order.product.productId),
      pricing: order.pricing,
      quantity: order.product.quantity,
      status: order.status,
    },
  });
}

// Create customer order

router.post(
  "/",
  requireOrigin,
  orderLimiter,
  async (req, res, next) => {

    const parsed = orderSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid order information",
        errors: parsed.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const input = parsed.data;

    const idempotencyKey = req.get("Idempotency-Key");

    if (
      typeof idempotencyKey !== "string" ||
      !/^[a-zA-Z0-9_-]{32,100}$/.test(idempotencyKey)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key is required",
      });
    }

    const requestHash = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");

    await ensureIdempotencyIndex();

    const existing = await findIdempotentOrder(
      idempotencyKey
    );

    if (existing) {
      return sendOrderResponse(
        res, existing, requestHash, true
      );
    }

    const session = await mongoose.startSession();

    let createdOrder;
    let replayed = false;

    try {

      await session.withTransaction(async () => {

        replayed = false;
        createdOrder = undefined;

        const existingOrder = await findIdempotentOrder(
          idempotencyKey, session
        );

        if (existingOrder) {
          createdOrder = existingOrder;
          replayed = true;
          return;
        }

        const product = await Product.findOne({
          key: "main",
          isActive: true,
        }).session(session);

        if (!product || product.salePrice <= 0) {
          const error = new Error("Product unavailable");
          error.statusCode = 400;
          throw error;
        }

        if (
          input.quantity < product.minQuantity ||
          input.quantity > product.maxQuantity
        ) {
          const error = new Error("Invalid order quantity");
          error.statusCode = 400;
          throw error;
        }

        if (product.trackStock) {

          const reserved = await Product.updateOne(
            {
              _id: product._id,
              stock: { $gte: input.quantity },
            },
            {
              $inc: { stock: -input.quantity },
            },
            { session }
          );

          if (reserved.modifiedCount !== 1) {
            const error = new Error("Insufficient stock");
            error.statusCode = 409;
            throw error;
          }
        }

        const subtotal = Math.round(
          product.salePrice * input.quantity * 100
        ) / 100;

        const settings = await getSettings(session);

        if (!settings.codEnabled) {
          const error = new Error(
            "Cash on Delivery is currently unavailable"
          );
          error.statusCode = 503;
          throw error;
        }

        const selectedZone = getDeliveryZones(settings).find(
          zone => zone.id === input.deliveryZone && zone.enabled
        );

        if (!selectedZone) {
          const error = new Error(
            "Delivery zone is unavailable. Please refresh checkout."
          );
          error.statusCode = 400;
          throw error;
        }

        const deliveryCharge = selectedZone.charge;

        if (
          input.quotedDeliveryCharge !== undefined &&
          input.quotedDeliveryCharge !== deliveryCharge
        ) {
          const error = new Error(
            "Delivery charge has changed. Please refresh checkout."
          );
          error.statusCode = 409;
          throw error;
        }

        const total = Math.round(
          (subtotal + deliveryCharge) * 100
        ) / 100;

        const orderId =
          "AN-" + randomBytes(6).toString("hex").toUpperCase();

        const [order] = await Order.create(
          [{
            orderId,
            idempotencyKey,
            requestHash,

            customer: {
              name: input.name,
              phone: input.phone,
              email: input.email,
              district: input.district,
              address: input.address,
              postCode: input.postCode,
              note: input.note,
            },

            product: {
              productId: product._id,
              name: product.name,
              sku: product.sku,
              image: product.mainImage,
              unitPrice: product.salePrice,
              quantity: input.quantity,
            },

            pricing: {
              subtotal,
              deliveryCharge,
              total,
              currency: "BDT",
            },

            deliveryZone: selectedZone.id,
            deliveryZoneName: selectedZone.name,

            paymentMethod: "cod",

            stockReserved: product.trackStock,

            status: "pending",
          }],
          { session }
        );

        createdOrder = order;

      });

      if (!replayed) {
        try {
          await sendPurchaseEvent(createdOrder, req);
        } catch {
          console.warn("Purchase tracking failed after order commit");
        }
      }

      return sendOrderResponse(
        res, createdOrder, requestHash, replayed
      );

    } catch (error) {

      if (error.code === 11000) {
        const existing = await findIdempotentOrder(
          idempotencyKey
        );

        if (existing) {
          return sendOrderResponse(
            res, existing, requestHash, true
          );
        }
      }

      next(error);

    } finally {
      await session.endSession();
    }
  }
);

// Admin order list

router.get(
  "/admin",
  requireAdmin,
  async (req, res, next) => {

    try {

      res.set("Cache-Control", "no-store");

      const page = Math.max(
        1,
        Number.parseInt(req.query.page, 10) || 1
      );

      const limit = 30;

      const filter = {};

      const allowedStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ];

      if (req.query.status) {
        if (!allowedStatuses.includes(req.query.status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid order status",
          });
        }

        filter.status = req.query.status;
      }

      const [orders, total] = await Promise.all([
        Order.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit),

        Order.countDocuments(filter),
      ]);

      res.json({
        success: true,
        orders,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });

    } catch (error) {
      next(error);
    }
  }
);

// Dashboard statistics

router.get(
  "/admin/stats",
  requireAdmin,
  async (req, res, next) => {

    try {

      res.set("Cache-Control", "no-store");

      const stats = await Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            orderValue: { $sum: "$pricing.total" },
          },
        },
      ]);

      res.json({
        success: true,
        stats,
      });

    } catch (error) {
      next(error);
    }
  }
);

// Admin order update

router.patch(
  "/admin/:id",
  requireOrigin,
  requireAdmin,
  async (req, res, next) => {

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const parsed = orderUpdateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid order update",
      });
    }

    const transitions = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["processing", "cancelled"],
      processing: ["shipped", "cancelled"],
      shipped: ["delivered", "returned"],
      delivered: ["returned"],
      cancelled: [],
      returned: [],
    };

    const session = await mongoose.startSession();

    let updatedOrder;

    try {

      await session.withTransaction(async () => {

        const order = await Order.findById(
          req.params.id
        ).session(session);

        if (!order) {
          const error = new Error("Order not found");
          error.statusCode = 404;
          throw error;
        }

        const nextStatus = parsed.data.status;

        if (nextStatus && nextStatus !== order.status) {

          if (!transitions[order.status].includes(nextStatus)) {
            const error = new Error(
              "Invalid order status transition"
            );
            error.statusCode = 400;
            throw error;
          }

          // Restore reserved stock when cancelled
          // before shipping.

          if (
            nextStatus === "cancelled" &&
            order.stockReserved
          ) {
            await Product.updateOne(
              { _id: order.product.productId },
              {
                $inc: {
                  stock: order.product.quantity,
                },
              },
              { session }
            );

            order.stockReserved = false;
          }

          order.status = nextStatus;
        }

        if (parsed.data.adminNote !== undefined) {
          order.adminNote = parsed.data.adminNote;
        }

        await order.save({ session });

        updatedOrder = order;

      });

      res.json({
        success: true,
        message: "Order updated successfully",
        order: updatedOrder,
      });

    } catch (error) {
      next(error);
    } finally {
      await session.endSession();
    }
  }
);

export default router;
