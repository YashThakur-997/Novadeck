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
} from "../controllers/client.controller";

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

export default router;
