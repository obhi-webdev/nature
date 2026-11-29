import mongoose from "mongoose";

const seoSchema = new mongoose.Schema({
  key: {
    type: String,
    default: "website",
    unique: true,
    immutable: true
  },

  title: { type: String, default: "" },
  description: { type: String, default: "" },
  keywords: { type: String, default: "" },

  canonicalUrl: { type: String, default: "" },

  ogTitle: { type: String, default: "" },
  ogDescription: { type: String, default: "" },
  ogImage: { type: String, default: "" },

  indexEnabled: {
    type: Boolean,
    default: false
  },

  followEnabled: {
    type: Boolean,
    default: true
  },

  structuredDataEnabled: {
    type: Boolean,
    default: true
  }

}, { timestamps: true });

export default mongoose.model("SEOSettings", seoSchema);
