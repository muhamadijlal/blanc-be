import "dotenv/config";

// Semua konfigurasi dibaca di satu tempat ini. File lain cukup `import { env }`.

export function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variabel lingkungan ${name} belum diisi. Cek file .env (lihat .env.example).`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    name: process.env.DB_NAME ?? "blanc",
  },
  jwt: {
    secret: required("JWT_SECRET"),
    accessExpiresIn: process.env.JWT_EXPIRES_IN ?? "15m", // umur access token (pendek)
    refreshDays: Number(process.env.REFRESH_TOKEN_DAYS ?? 7), // umur refresh token
  },
};

export const isProduction = env.nodeEnv === "production";
