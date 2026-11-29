import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
      immutable: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    sku: {
      type: String,
      default: "AN-001",
      trim: true,
      maxlength: 100,
    },

    shortDescription: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    description: {
      type: String,
      default: "",
      maxlength: 20000,
    },

    regularPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    salePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    stock: {
      type: Number,
      default: 0,
      min: 0,
    },

    trackStock: {
      type: Boolean,
      default: true,
    },

    mainImage: {
      type: String,
      default: "",
    },

    gallery: {
      type: [String],
      default: [],
    },

    benefits: {
      type: [String],
      default: [],
    },

    features: {
      type: [String],
      default: [],
    },

    buttonText: {
      type: String,
      default: "অর্ডার করুন",
      maxlength: 100,
    },

    stockText: {
      type: String,
      default: "",
      maxlength: 200,
    },

    minQuantity: {
      type: Number,
      default: 1,
      min: 1,
    },

    maxQuantity: {
      type: Number,
      default: 10,
      min: 1,
    },

    isActive: {
      type: Boolean,
      default: false,
    },
  },

  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual("discountPercentage").get(function () {
  if (!this.regularPrice || this.salePrice >= this.regularPrice) {
    return 0;
  }

  return Math.round(
    ((this.regularPrice - this.salePrice) /
      this.regularPrice) * 100
  );
});

productSchema.virtual("inStock").get(function () {
  return !this.trackStock || this.stock > 0;
});

productSchema.pre("validate", function () {
  if (this.salePrice > this.regularPrice) {
    this.invalidate(
      "salePrice",
      "Sale price cannot exceed regular price"
    );
  }

  if (this.maxQuantity < this.minQuantity) {
    this.invalidate(
      "maxQuantity",
      "Maximum quantity cannot be below minimum quantity"
    );
  }
});

export default mongoose.model("Product", productSchema);
