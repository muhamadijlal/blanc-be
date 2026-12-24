export async function up(db) {
  await db.query(`
    CREATE TABLE articles (
      id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      slug         VARCHAR(200) NOT NULL UNIQUE,
      title        VARCHAR(255) NOT NULL,
      excerpt      TEXT NOT NULL,
      category_id  INT UNSIGNED NULL,
      tags         JSON NOT NULL,
      published_at DATE NOT NULL,
      read_min     SMALLINT UNSIGNED NOT NULL DEFAULT 1,
      views        INT UNSIGNED NOT NULL DEFAULT 0,
      unique_views INT UNSIGNED NOT NULL DEFAULT 0,
      status       ENUM('draft','published','inactive') NOT NULL DEFAULT 'draft',
      seed         INT UNSIGNED NOT NULL DEFAULT 1,
      template     ENUM('classic','hero','split') NOT NULL DEFAULT 'classic',
      body         JSON NOT NULL,
      refs         JSON NOT NULL,
      created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_articles_status_date (status, published_at),
      CONSTRAINT fk_articles_category FOREIGN KEY (category_id)
        REFERENCES categories (id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

export async function down(db) {
  await db.query("DROP TABLE IF EXISTS articles");
}
