import { Router } from "express";
import { getRestaurantBySlug } from "../controllers/restaurant.controller";
import {
  createOrJoinSession,
  getTableAvailability,
  getSession,
  createOrder,
  getInvoicePdf,
} from "../controllers/order.controller";

const router = Router();

router.get("/:slug", getRestaurantBySlug);
router.get("/:slug/tables", getTableAvailability);
router.post("/:slug/sessions", createOrJoinSession);
router.get("/:slug/sessions/:sessionId", getSession);
router.get("/:slug/sessions/:sessionId/invoice.pdf", getInvoicePdf);
router.post("/:slug/orders", createOrder);

export default router;
