import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["content", "reviews", "faq", "cta"],
    required: true,
  },
  title: String,
  description: String,
  image: String,
  enabled: Boolean,
  items: [{
    title: String,
    text: String,
    image: String,
    _id: false,
  }],
}, { _id: false });

const landingSchema = new mongoose.Schema({
  key: {
    type: String,
    default: "main",
    unique: true,
    immutable: true,
  },

  heroHeading: { type: String, default: "" },
  heroSubheading: { type: String, default: "" },
  heroImage: { type: String, default: "" },

  // ARISHA_BENEFITS_MEDIA_V3
  benefitsMediaType: {
    type: String,
    enum: ["none", "image", "video"],
    default: "none",
  },
  benefitsMediaImage: {
    type: String,
    default: "",
    maxlength: 2000,
  },
  benefitsMediaVideoUrl: {
    type: String,
    default: "",
    maxlength: 2000,
  },

  galleryHeading: {
    type: String,
    default: "প্রোডাক্টটি কাছ থেকে দেখুন",
  },

  benefitsHeading: {
    type: String,
    default: "প্রোডাক্টের বিস্তারিত ও বিশেষত্ব",
  },

  showGallery: { type: Boolean, default: true },
  showBenefits: { type: Boolean, default: true },

  sections: {
    type: [sectionSchema],
    default: [],
  },

}, { timestamps: true });

export default mongoose.model("LandingContent", landingSchema);
