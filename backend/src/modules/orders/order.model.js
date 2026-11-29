import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    idempotencyKey: {
      type: String,
      maxlength: 100,
      immutable: true,
      select: false,
    },

    requestHash: {
      type: String,
      maxlength: 64,
      immutable: true,
      select: false,
    },

    customer: {
      name: {
        type: String,
        required: true,
      },
      phone: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        default: "",
      },
      district: {
        type: String,
        required: true,
      },
      address: {
        type: String,
        required: true,
      },
      postCode: {
        type: String,
        default: "",
      },
      note: {
        type: String,
        default: "",
      },
    },

    product: {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      name: String,
      sku: String,
      image: String,
      unitPrice: Number,
      quantity: Number,
    },

    pricing: {
      subtotal: Number,
      deliveryCharge: Number,
      total: Number,
      currency: {
        type: String,
        default: "BDT",
      },
    },

    deliveryZone: {
      type: String,
      maxlength: 64,
      required: true,
    },

    deliveryZoneName: {
      type: String,
      default: "",
      maxlength: 100,
    },

    paymentMethod: {
      type: String,
      enum: ["cod"],
      default: "cod",
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refunded"],
      default: "unpaid",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
      index: true,
    },

    stockReserved: {
      type: Boolean,
      default: false,
    },

    adminNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

orderSchema.index(
  { idempotencyKey: 1 },
  {
    name: "unique_order_idempotency",
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

export default mongoose.model("Order", orderSchema);
