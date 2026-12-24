import { rateLimit } from "express-rate-limit";

function createLimiter({ windowMinutes, max, message }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7", // kirim header RateLimit-* agar klien tahu sisa jatahnya
    legacyHeaders: false,
    message: { success: false, message },
  });
}

/** Batas umum untuk seluruh API: 300 request / 15 menit per IP. */
export const apiLimiter = createLimiter({
  windowMinutes: 15,
  max: 300,
  message: "Terlalu banyak permintaan, coba lagi nanti.",
});

/** Lebih ketat untuk login supaya sulit ditebak paksa: 10 percobaan / 15 menit per IP. */
export const loginLimiter = createLimiter({
  windowMinutes: 15,
  max: 10,
  message: "Terlalu banyak percobaan login, coba lagi dalam 15 menit.",
});
