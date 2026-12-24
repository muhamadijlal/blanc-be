import { AppError } from "../utils/AppError.js";
import { isProduction } from "../config/env.js";

/** Dipakai untuk URL yang tidak punya route. */
export function notFoundHandler(req, _res, next) {
  next(AppError.notFound(`Rute ${req.method} ${req.originalUrl} tidak ada`));
}

/** Semua error di aplikasi berakhir di sini, supaya format responsnya selalu sama. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let { statusCode = 500, message, details } = normalize(err);

  if (statusCode >= 500) {
    console.error(err); // error tak terduga: catat lengkap di log server
    if (isProduction) message = "Terjadi kesalahan pada server";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details && { errors: details }),
  });
}

/** Ubah berbagai jenis error menjadi bentuk { statusCode, message, details }. */
function normalize(err) {
  if (err instanceof AppError) return err;

  // JSON di body request rusak
  if (err.type === "entity.parse.failed") {
    return { statusCode: 400, message: "Format JSON tidak valid" };
  }
  // Data duplikat (mis. slug atau email sudah dipakai)
  if (err.code === "ER_DUP_ENTRY") {
    return { statusCode: 409, message: "Data dengan nilai tersebut sudah ada" };
  }
  // Merujuk data lain yang tidak ada (mis. category_id salah)
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return { statusCode: 400, message: "Data yang dirujuk tidak ditemukan" };
  }
  // Masih dipakai data lain
  if (err.code === "ER_ROW_IS_REFERENCED_2") {
    return { statusCode: 409, message: "Data masih dipakai oleh data lain" };
  }
  // Ditolak CORS
  if (err.message?.includes("CORS")) {
    return { statusCode: 403, message: err.message };
  }
  return { statusCode: 500, message: err.message };
}
