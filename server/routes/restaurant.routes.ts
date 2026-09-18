import { Router } from "express";
import { getRestaurantBySlug, getRestaurantOffers } from "../controllers/restaurant.controller";
import {
  createOrJoinSession,
  getTableAvailability,
  getSession,
  switchTableSession,
  releaseSession,
  createOrder,
  getInvoicePdf,
} from "../controllers/order.controller";
import { createWaiterCall } from "../controllers/waiter.controller";

const router = Router();

router.get("/:slug", getRestaurantBySlug);
router.get("/:slug/offers", getRestaurantOffers);
router.get("/:slug/tables", getTableAvailability);
router.post("/:slug/sessions", createOrJoinSession);
router.get("/:slug/sessions/:sessionId", getSession);
router.post("/:slug/sessions/:sessionId/switch-table", switchTableSession);
router.post("/:slug/sessions/:sessionId/release", releaseSession);
router.get("/:slug/sessions/:sessionId/invoice.pdf", getInvoicePdf);
router.post("/:slug/orders", createOrder);
router.post("/:slug/waiter-call", createWaiterCall);

export default router;
