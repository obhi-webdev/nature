import app from "../backend/src/app.js";
import {
  connectDatabase
} from "../backend/src/config/database.js";

export default async function handler(req, res) {

  try {

    const connected = await connectDatabase();

    if (!connected) {
      throw new Error("Database unavailable");
    }

  } catch {

    return res.status(503).json({
      success: false,
      message: "Service temporarily unavailable"
    });
  }

  return app(req, res);
}
