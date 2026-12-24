const categories = [
  ["desain", "Desain"],
  ["refleksi", "Refleksi"],
  ["produktivitas", "Produktivitas"],
  ["teknologi", "Teknologi"],
  ["perjalanan", "Perjalanan"],
  ["ide", "Ide"],
  ["buku", "Buku"],
];

export async function run(db) {
  for (const [slug, name] of categories) {
    await db.query(
      "INSERT INTO categories (slug, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)",
      [slug, name],
    );
  }
  console.log(`  ${categories.length} kategori`);
}
