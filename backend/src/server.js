import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const PORT = Number(process.env.PORT || 5002);

const startServer = async () => {
  try {
    const connected = await connectDatabase();

    if (!connected && process.env.NODE_ENV === "production") {
      throw new Error("Database configuration is required");
    }

    app.listen(PORT, () => {
      console.log("Arisha Natural Backend");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
