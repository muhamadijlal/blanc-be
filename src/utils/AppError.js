/**
 * Error yang "sengaja" kita lempar (mis. data tidak ditemukan).
 * Error handler akan mengubahnya menjadi respons JSON dengan status yang sesuai.
 */
export class AppError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message = "Permintaan tidak valid", details) {
    return new AppError(400, message, details);
  }
  static unauthorized(message = "Perlu login") {
    return new AppError(401, message);
  }
  static notFound(message = "Data tidak ditemukan") {
    return new AppError(404, message);
  }
  static conflict(message = "Data sudah ada") {
    return new AppError(409, message);
  }
}
