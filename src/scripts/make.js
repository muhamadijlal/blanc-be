import { mkdir, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Membuat file migration / seeder baru dari template.
//   npm run make:migration -- create_posts_table
//   npm run make:seeder -- posts

const [type, rawName] = process.argv.slice(2);
const name = rawName?.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

const migrationTemplate = `export async function up(db) {
  await db.query(\`
    -- tulis perubahan database di sini
  \`);
}

export async function down(db) {
  // batalkan perubahan di atas
}
`;

const seederTemplate = `export async function run(db) {
  // isi data awal di sini, contoh:
  // await db.query("INSERT INTO ... VALUES (?, ?)", [a, b]);
}
`;

async function create(folder, fileName, content) {
  const dir = new URL(`../../database/${folder}/`, import.meta.url);
  await mkdir(fileURLToPath(dir), { recursive: true });
  await writeFile(new URL(fileName, dir), content, { flag: "wx" }); // "wx": jangan timpa file yang sudah ada
  console.log(`Dibuat: database/${folder}/${fileName}`);
}

try {
  if (!name || !["migration", "seeder"].includes(type)) {
    throw new Error("Pemakaian: npm run make:migration -- <nama>  atau  npm run make:seeder -- <nama>");
  }

  if (type === "migration") {
    const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14); // 20261225143000
    await create("migrations", `${timestamp}_${name}.js`, migrationTemplate);
  } else {
    const dir = fileURLToPath(new URL("../../database/seeders/", import.meta.url));
    const existing = await readdir(dir).catch(() => []);
    const next = String(existing.length + 1).padStart(2, "0");
    await create("seeders", `${next}_${name}.js`, seederTemplate);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
