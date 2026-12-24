import { Router } from "express";
import * as controller from "../controllers/category.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { categorySchema, idParamSchema } from "../validators/category.validator.js";

const router = Router();

// Publik
router.get("/", controller.list);

// Admin
router.post("/", requireAuth, validate(categorySchema), controller.create);
router.put("/:id", requireAuth, validate(idParamSchema, "params"), validate(categorySchema), controller.update);
router.delete("/:id", requireAuth, validate(idParamSchema, "params"), controller.remove);

export default router;
