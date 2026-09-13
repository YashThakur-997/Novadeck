import { Router } from "express";
import { login } from "../controllers/auth.controller";
import { createRateLimiter } from "../middleware/rate-limit";

const router = Router();

const loginLimiter = createRateLimiter(60 * 1000, 10);

router.post("/login", loginLimiter, login);

export default router;
