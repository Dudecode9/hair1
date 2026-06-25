import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import directorRoutes from "./routes/directorRoutes.js";
import knowledgeRoutes from "./routes/knowledgeRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import apiV1Routes from "./routes/apiV1Routes.js";
import { getAllowedOrigins } from "./config/auth.js";
import { getHealth } from "./controllers/healthController.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { verifyOrigin } from "./middleware/verifyOrigin.js";

dotenv.config();

const app = express();
const allowedOrigins = getAllowedOrigins();

app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "25mb" }));
app.use(requestLogger);
app.use(verifyOrigin);

app.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Help Desk API",
    versions: ["v1"],
    latest: "/api/v1",
    legacy: {
      supported: true,
      health: "/api/health",
    },
  });
});

app.get("/api/health", getHealth);
app.use("/api/v1", apiV1Routes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/director", directorRoutes);
app.use("/api/knowledge", knowledgeRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/reviews", reviewRoutes);

app.get("/", (req, res) => {
  res.send("Help Desk API is running");
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
