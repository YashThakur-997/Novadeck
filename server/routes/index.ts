import { Router } from "express";
import restaurantRoutes from "./restaurant.routes";
import authRoutes from "./auth.routes";
import adminRoutes from "./admin.routes";
import clientRoutes from "./client.routes";

const router = Router();

router.use("/api/auth", authRoutes);
router.use("/api/admin", adminRoutes);
router.use("/api/client", clientRoutes);
router.use("/api", restaurantRoutes);

export default router;
