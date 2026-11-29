import mongoose from "mongoose";

const schema = new mongoose.Schema({
  key: {
    type: String,
    default: "meta",
    unique: true,
    immutable: true
  },

  pixelId: { type: String, default: "" },

  pixelEnabled: { type: Boolean, default: false },

  capiEnabled: { type: Boolean, default: false },

  encryptedToken: {
    type: String,
    default: "",
    select: false
  },

  testEventCode: { type: String, default: "" },

  events: {
    PageView: { type: Boolean, default: true },
    ViewContent: { type: Boolean, default: true },
    AddToCart: { type: Boolean, default: true },
    InitiateCheckout: { type: Boolean, default: true },
    Purchase: { type: Boolean, default: true }
  }

}, { timestamps: true });

export default mongoose.model("TrackingSettings", schema);
