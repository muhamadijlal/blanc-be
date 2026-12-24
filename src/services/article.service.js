import { query } from "../config/database.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

// ---------- Bantuan ----------

const SUMMARY_COLUMNS = `
  a.id, a.slug, a.title, a.excerpt, a.tags, a.status, a.seed, a.template,
  a.published_at AS date, a.read_min AS readMin,
  a.views, a.unique_views AS uniqueViews,
  c.slug AS category, c.name AS categoryName`;

const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, a.body, a.refs`;

const FROM = "FROM articles a LEFT JOIN categories c ON c.id = a.category_id";

// MariaDB mengembalikan kolom JSON sebagai teks, MySQL sebagai objek. Fungsi ini menangani keduanya.
const fromJson = (value) => (typeof value === "string" ? JSON.parse(value) : value);

function toArticle(row) {
  const { refs, ...article } = row;
  return {
    ...article,
    tags: fromJson(row.tags),
    ...(row.body !== undefined && { body: fromJson(row.body), references: fromJson(refs) }),
  };
}

async function findCategoryId(slug) {
  if (!slug) return null;
  const [category] = await query("SELECT id FROM categories WHERE slug = ?", [slug]);
  if (!category) throw AppError.badRequest(`Kategori "${slug}" tidak ditemukan`);
  return category.id;
}

/** Jika slug sudah dipakai, tambahkan -2, -3, dst. sampai unik. */
async function makeUniqueSlug(base, ignoreId = 0) {
  let slug = base;
  for (let n = 2; ; n++) {
    const [taken] = await query("SELECT id FROM articles WHERE slug = ? AND id <> ?", [slug, ignoreId]);
    if (!taken) return slug;
    slug = `${base}-${n}`;
  }
}

// ---------- Membaca ----------

/**
 * Daftar artikel dengan filter dan pagination.
 * `publicOnly` = true -> hanya artikel terbit (untuk pembaca). false -> semua status (untuk admin).
 */
export async function list({ page, limit, category, q, status }, { publicOnly }) {
  const where = [];
  const params = [];

  if (publicOnly) where.push("a.status = 'published'");
  else if (status) (where.push("a.status = ?"), params.push(status));

  if (category) (where.push("c.slug = ?"), params.push(category));
  if (q) (where.push("(a.title LIKE ? OR a.excerpt LIKE ?)"), params.push(`%${q}%`, `%${q}%`));

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [{ total }] = await query(`SELECT COUNT(*) AS total ${FROM} ${whereSql}`, params);

  // page & limit sudah divalidasi menjadi angka bulat, jadi aman ditulis langsung (LIMIT tidak bisa memakai `?`).
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT ${SUMMARY_COLUMNS} ${FROM} ${whereSql}
     ORDER BY a.published_at DESC, a.id DESC LIMIT ${limit} OFFSET ${offset}`,
    params,
  );

  return {
    items: rows.map(toArticle),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getPublishedBySlug(slug) {
  const [row] = await query(`SELECT ${DETAIL_COLUMNS} ${FROM} WHERE a.slug = ? AND a.status = 'published'`, [slug]);
  if (!row) throw AppError.notFound("Artikel tidak ditemukan");
  return toArticle(row);
}

export async function getById(id) {
  const [row] = await query(`SELECT ${DETAIL_COLUMNS} ${FROM} WHERE a.id = ?`, [id]);
  if (!row) throw AppError.notFound("Artikel tidak ditemukan");
  return toArticle(row);
}

// ---------- Menulis ----------

export async function create(data) {
  const slug = await makeUniqueSlug(data.slug ?? slugify(data.title));
  const categoryId = await findCategoryId(data.category);

  const result = await query(
    `INSERT INTO articles
       (slug, title, excerpt, category_id, tags, published_at, read_min, status, seed, template, body, refs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug, data.title, data.excerpt, categoryId, JSON.stringify(data.tags), data.date,
      data.readMin, data.status, data.seed, data.template,
      JSON.stringify(data.body), JSON.stringify(data.references),
    ],
  );
  return getById(result.insertId);
}

export async function update(id, changes) {
  const current = await getById(id);
  const data = { ...current, ...changes };
  const categoryId = await findCategoryId(data.category);

  await query(
    `UPDATE articles SET
       slug = ?, title = ?, excerpt = ?, category_id = ?, tags = ?, published_at = ?,
       read_min = ?, status = ?, seed = ?, template = ?, body = ?, refs = ?
     WHERE id = ?`,
    [
      data.slug, data.title, data.excerpt, categoryId, JSON.stringify(data.tags), data.date,
      data.readMin, data.status, data.seed, data.template,
      JSON.stringify(data.body), JSON.stringify(data.references), id,
    ],
  );
  return getById(id);
}

export async function remove(id) {
  await getById(id); // pastikan ada, kalau tidak -> 404
  await query("DELETE FROM articles WHERE id = ?", [id]);
}

/** Dipanggil frontend setiap kali artikel dibuka pembaca. */
export async function addView(slug) {
  const result = await query("UPDATE articles SET views = views + 1 WHERE slug = ? AND status = 'published'", [slug]);
  if (result.affectedRows === 0) throw AppError.notFound("Artikel tidak ditemukan");
}
