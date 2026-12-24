import cors from "cors";
import { env } from "../config/env.js";

// Hanya alamat frontend di CORS_ORIGIN yang boleh memanggil API dari browser.
export const corsMiddleware = cors({
  origin(origin, callback) {
    // Request tanpa header Origin (curl, Postman, server-ke-server) tetap diizinkan.
    if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS`));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true, // izinkan browser mengirim cookie refresh token
  maxAge: 86400,
});
