import { Router } from "express";
import restaurantRoutes from "./restaurant.routes";

const router = Router();

router.use("/api", restaurantRoutes);

export default router;
