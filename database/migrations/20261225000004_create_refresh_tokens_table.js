// Refresh token disimpan sebagai hash SHA-256 (token aslinya hanya ada di cookie pengguna).
export async function up(db) {
  await db.query(`
    CREATE TABLE refresh_tokens (
      id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id    INT UNSIGNED NOT NULL,
      token_hash CHAR(64) NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      revoked_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_refresh_user (user_id),
      CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

export async function down(db) {
  await db.query("DROP TABLE IF EXISTS refresh_tokens");
}
