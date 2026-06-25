import express from "express";
import authRoutes from "./authRoutes.js";
import adminRoutes from "./adminRoutes.js";
import ticketRoutes from "./ticketRoutes.js";
import directorRoutes from "./directorRoutes.js";
import knowledgeRoutes from "./knowledgeRoutes.js";
import serviceRoutes from "./serviceRoutes.js";
import reviewRoutes from "./reviewRoutes.js";
import { getHealth } from "../controllers/healthController.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    version: "v1",
    message: "Help Desk API v1",
    endpoints: {
      health: "/api/v1/health",
      auth: "/api/v1/auth",
      admin: "/api/v1/admin",
      tickets: "/api/v1/tickets",
      director: "/api/v1/director",
      knowledge: "/api/v1/knowledge",
      services: "/api/v1/services",
      reviews: "/api/v1/reviews",
    },
  });
});

router.get("/health", getHealth);
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/tickets", ticketRoutes);
router.use("/director", directorRoutes);
router.use("/knowledge", knowledgeRoutes);
router.use("/services", serviceRoutes);
router.use("/reviews", reviewRoutes);

export default router;
