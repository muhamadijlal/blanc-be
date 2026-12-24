import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { corsMiddleware } from "./middlewares/cors.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";
import routes from "./routes/index.js";

// Di sini aplikasi dirakit. Urutan middleware penting: dijalankan dari atas ke bawah.
const app = express();

app.use(helmet()); //                       header keamanan standar
app.use(corsMiddleware); //                 izin akses dari frontend
app.use(express.json({ limit: "2mb" })); // membaca body JSON
app.use(cookieParser()); //                 membaca cookie (refresh token)
app.use("/api", apiLimiter); //             batasi jumlah request
app.use("/api", routes); //                 semua route

app.use(notFoundHandler); // URL tidak dikenal -> 404
app.use(errorHandler); //    harus paling akhir

export default app;
