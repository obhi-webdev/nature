import mongoose from "mongoose";

export const connectDatabase = async () => {
  if (!process.env.MONGODB_URI) {
    console.warn("MongoDB URI is not configured.");
    return false;
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("MongoDB connected successfully.");
  return true;
};
