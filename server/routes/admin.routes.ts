import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  createClient,
  deleteClient,
  listClients,
} from "../controllers/admin.controller";

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get("/clients", listClients);
router.post("/clients", createClient);
router.delete("/clients/:id", deleteClient);

export default router;
