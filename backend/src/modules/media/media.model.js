import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema(
  {
    fileId: {
      type: String,
      required: true,
      unique: true,
    },

    url: {
      type: String,
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      enum: [
        "product",
        "gallery",
        "banner",
        "review",
        "logo",
        "favicon",
        "general"
      ],
      default: "general",
    },

    width: Number,
    height: Number,
    size: Number,

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Media", mediaSchema);
