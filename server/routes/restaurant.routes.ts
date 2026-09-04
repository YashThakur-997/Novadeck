import { Router } from "express";
import { getRestaurantBySlug } from "../controllers/restaurant.controller";

const router = Router();

router.get("/:slug", getRestaurantBySlug);

export default router;
