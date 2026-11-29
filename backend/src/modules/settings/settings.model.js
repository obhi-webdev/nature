import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "website",
      unique: true,
      immutable: true,
    },

    brandName: {
      type: String,
      default: "Arisha Natural",
    },

    logo: {
      type: String,
      default: "",
    },

    favicon: {
      type: String,
      default: "",
    },

    phone: {
      type: String,
      default: "",
    },

    whatsapp: {
      type: String,
      default: "",
    },

    email: {
      type: String,
      default: "",
    },

    address: {
      type: String,
      default: "",
    },

    facebookUrl: {
      type: String,
      default: "",
    },

    instagramUrl: {
      type: String,
      default: "",
    },

    deliveryZones: {
      type: [{
        _id: false,
        id: { type: String, required: true },
        name: { type: String, required: true },
        charge: { type: Number, min: 0, max: 10000, required: true },
        enabled: { type: Boolean, default: true },
      }],
      default: undefined,
    },

    delivery: {
      insideDhaka: {
        type: Number,
        default: 80,
        min: 0,
      },

      outsideDhaka: {
        type: Number,
        default: 130,
        min: 0,
      },
    },

    codEnabled: {
      type: Boolean,
      default: true,
    },

    primaryColor: {
      type: String,
      default: "#234D35",
    },

    announcement: {
      type: String,
      default: "",
    },

    announcementEnabled: {
      type: Boolean,
      default: false,
    },

    copyright: {
      type: String,
      default: "",
    },
  },

  { timestamps: true }
);

export default mongoose.model(
  "WebsiteSettings",
  settingsSchema
);
