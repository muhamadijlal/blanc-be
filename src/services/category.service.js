import { query } from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

export const list = () => query("SELECT id, slug, name FROM categories ORDER BY name");

async function findById(id) {
  const [category] = await query("SELECT id, slug, name FROM categories WHERE id = ?", [id]);
  if (!category) throw AppError.notFound("Kategori tidak ditemukan");
  return category;
}

export async function create({ name, slug }) {
  const result = await query("INSERT INTO categories (slug, name) VALUES (?, ?)", [slug ?? slugify(name), name]);
  return findById(result.insertId);
}

export async function update(id, { name, slug }) {
  await findById(id);
  await query("UPDATE categories SET name = ?, slug = ? WHERE id = ?", [name, slug ?? slugify(name), id]);
  return findById(id);
}

export async function remove(id) {
  await findById(id);
  // Artikel yang memakai kategori ini tidak ikut terhapus; kolom kategorinya menjadi kosong.
  await query("DELETE FROM categories WHERE id = ?", [id]);
}
