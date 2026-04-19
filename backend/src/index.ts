// Load .env first so PINECONE_INDEX_NAME etc. are available when other modules load
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/database";
import routes from "./routes";

const app = express();
const PORT = parseInt(process.env.PORT || "4000", 10);

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api", routes);

// Health check endpoint (includes config hints for debugging API errors)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    timestamp: new Date().toISOString(),
    config: {
      openai: process.env.OPENAI_API_KEY ? "set" : "missing",
      pinecone: process.env.PINECONE_API_KEY ? "set" : "missing",
    },
  });
});

// Error handling middleware
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error(err.stack);
    res.status(500).json({
      success: false,
      message: "Something went wrong!",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
);

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`✅ MongoDB connected successfully`);
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`🌐 Network access: http://<YOUR_IP>:${PORT}/health`);
      console.log(
        `💡 Find your IP: Run 'ifconfig | grep "inet " | grep -v 127.0.0.1' in terminal`
      );
      if (!process.env.OPENAI_API_KEY) {
        console.warn(
          "⚠️  OPENAI_API_KEY is not set — /conversations/:id/start and /respond will fail. Add it to backend/.env"
        );
      }
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
