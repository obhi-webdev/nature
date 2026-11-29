import mongoose from "mongoose";

let connectionPromise = null;

export const connectDatabase = async () => {

  if (!process.env.MONGODB_URI) {
    console.warn("MongoDB URI is not configured.");
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (!connectionPromise) {

    connectionPromise = mongoose.connect(
      process.env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
        minPoolSize: 0,
        maxIdleTimeMS: 60000
      }
    ).finally(() => {
      connectionPromise = null;
    });
  }

  await connectionPromise;

  return mongoose.connection.readyState === 1;
};
