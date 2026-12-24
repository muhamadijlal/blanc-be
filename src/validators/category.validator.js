import { z } from "zod";

const slugRule = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung");

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100),
  slug: slugRule.max(100).optional(), // kosong = dibuat otomatis dari nama
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("ID harus berupa angka positif"),
});
