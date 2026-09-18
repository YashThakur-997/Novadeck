import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getRestaurantSettings,
  updateRestaurantSettings,
  getUploadSignature,
  listOffers,
  createOffer,
  updateOffer,
  deleteOffer,
} from "../controllers/client.controller";
import {
  listTables,
  getTableSession,
  updateOrder,
  updateSession,
  closeSession,
  manualOpenSession,
  createClientOrder,
  transferSession,
  releaseTable,
  getClientInvoicePdf,
} from "../controllers/order.controller";
import {
  listWaiterCalls,
  acknowledgeWaiterCall,
} from "../controllers/waiter.controller";

const router = Router();

router.use(authenticate);
router.use(authorize("CLIENT"));

// Image upload
router.get("/upload-signature", getUploadSignature);

// Restaurant settings
router.get("/settings", getRestaurantSettings);
router.patch("/settings", updateRestaurantSettings);

// Categories
router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.patch("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

// Menu items
router.get("/items", getMenuItems);
router.post("/items", createMenuItem);
router.patch("/items/:id", updateMenuItem);
router.delete("/items/:id", deleteMenuItem);

// Offers (promotional banners)
router.get("/offers", listOffers);
router.post("/offers", createOffer);
router.patch("/offers/:id", updateOffer);
router.delete("/offers/:id", deleteOffer);

// Live tables / orders
router.get("/tables", listTables);
router.post("/tables/manual-open", manualOpenSession);
router.post("/orders", createClientOrder);
router.get("/tables/:sessionId", getTableSession);
router.get("/tables/:sessionId/invoice.pdf", getClientInvoicePdf);
router.patch("/tables/:sessionId/orders/:orderId", updateOrder);
router.patch("/tables/:sessionId", updateSession);
router.post("/tables/:sessionId/transfer", transferSession);
router.post("/tables/:sessionId/release", releaseTable);
router.post("/tables/:sessionId/close", closeSession);

// Waiter calls ("ring the bell")
router.get("/waiter-calls", listWaiterCalls);
router.post("/waiter-calls/:id/acknowledge", acknowledgeWaiterCall);

export default router;
