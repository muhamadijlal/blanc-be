import { Router } from "express";
import * as controller from "../controllers/article.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  adminListQuerySchema,
  createArticleSchema,
  publicListQuerySchema,
  slugParamSchema,
  updateArticleSchema,
} from "../validators/article.validator.js";
import { idParamSchema } from "../validators/category.validator.js";

// ----- Publik: /api/articles -----
export const publicRouter = Router();

publicRouter.get("/", validate(publicListQuerySchema, "query"), controller.listPublic);
publicRouter.get("/:slug", validate(slugParamSchema, "params"), controller.getPublic);
publicRouter.post("/:slug/views", validate(slugParamSchema, "params"), controller.addView);

// ----- Admin: /api/admin/articles (semua route di bawah wajib login) -----
export const adminRouter = Router();

adminRouter.use(requireAuth);
adminRouter.get("/", validate(adminListQuerySchema, "query"), controller.listAdmin);
adminRouter.post("/", validate(createArticleSchema), controller.create);
adminRouter.get("/:id", validate(idParamSchema, "params"), controller.getAdmin);
adminRouter.put("/:id", validate(idParamSchema, "params"), validate(updateArticleSchema), controller.update);
adminRouter.delete("/:id", validate(idParamSchema, "params"), controller.remove);
