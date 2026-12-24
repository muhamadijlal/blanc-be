import { Router } from "express";
import { adminRouter, publicRouter } from "./article.routes.js";
import authRoutes from "./auth.routes.js";
import categoryRoutes from "./category.routes.js";

// Daftar seluruh route API. Semuanya diawali /api (lihat app.js).
const router = Router();

router.get("/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));

router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/articles", publicRouter);
router.use("/admin/articles", adminRouter);

export default router;
