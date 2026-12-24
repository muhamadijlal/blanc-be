import app from "./app.js";
import { pool } from "./config/database.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log(`Blanc API berjalan di http://localhost:${env.port}/api`);
});

// Matikan server dengan rapi (Ctrl+C) agar koneksi database tertutup.
function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
