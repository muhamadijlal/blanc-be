# Blanc Backend

REST API untuk Blanc: **Node.js + Express 5 + MySQL/MariaDB**.

## Menjalankan

Prasyarat: Node.js 20+, MySQL atau MariaDB yang sedang berjalan.

```bash
cd backend
npm install
cp .env.example .env      # lalu isi DB_*
npm run key:generate      # membuat JWT_SECRET acak dan menulisnya ke .env
npm run db:migrate        # membuat database dan tabel
npm run db:seed           # mengisi akun admin dan kategori
npm run dev               # http://localhost:4000/api
```

## Perintah (npm run ...)

| Perintah | Fungsi |
|---|---|
| `dev` | Jalankan dengan auto-restart saat file berubah |
| `start` | Jalankan untuk produksi |
| `key:generate` | Buat `JWT_SECRET` acak dan ganti otomatis di `.env` (sesi login lama tidak berlaku) |
| `db:migrate` | Jalankan migration yang belum pernah dijalankan |
| `db:rollback` | Batalkan batch migration terakhir |
| `db:fresh` | Hapus semua tabel, lalu migrate dari awal (**data hilang**) |
| `db:status` | Lihat migration mana yang sudah/belum dijalankan |
| `db:seed` | Jalankan semua seeder. Satu saja: `npm run db:seed -- categories` |
| `db:reset` | `db:fresh` + `db:seed` (kembali ke kondisi awal) |
| `make:migration -- nama` | Buat file migration baru, mis. `create_comments_table` |
| `make:seeder -- nama` | Buat file seeder baru |

## Migration dan seeder

- **Migration** (`database/migrations/`) adalah riwayat perubahan struktur database, satu file per perubahan, dijalankan berurutan sesuai nama file. Tiap file punya `up` (terapkan) dan `down` (batalkan). Yang sudah dijalankan dicatat di tabel `migrations`, jadi aman dijalankan berulang.
- **Seeder** (`database/seeders/`) mengisi data awal (akun admin di `01_users.js`, kategori di `02_categories.js`). Ditulis agar aman diulang.
- Jangan mengubah migration yang sudah dijalankan. Untuk perubahan baru, buat migration baru dengan `npm run make:migration -- tambah_kolom_x`.

## Struktur dan alur request

```text
src/
├─ server.js            # menyalakan server
├─ app.js               # merakit middleware dan route
├─ config/              # env.js (konfigurasi), database.js (koneksi MySQL)
├─ routes/              # URL -> middleware -> controller
├─ middlewares/         # cors, rateLimiter, auth (JWT), validate, errorHandler
├─ validators/          # aturan data request (zod)
├─ controllers/         # ambil request, panggil service, kirim respons
├─ services/            # logika bisnis + query database
├─ utils/               # AppError, response, slugify
├─ database/            # migrator (runner migration)
└─ scripts/             # migrate, seed, make, generate-secret

database/
├─ migrations/          # riwayat perubahan tabel
└─ seeders/             # data awal
```

Alur: `request → route → (rate limit, auth, validasi) → controller → service → database`.
Error apa pun di jalur ini ditangkap `errorHandler`, jadi responsnya selalu seragam.

Format respons:

```json
{ "success": true, "data": {}, "meta": {} }
{ "success": false, "message": "Penjelasan", "errors": [{ "field": "email", "message": "..." }] }
```

## Endpoint

| Method | URL | Akses | Fungsi |
|---|---|---|---|
| GET | `/api/health` | publik | Cek server hidup |
| POST | `/api/auth/login` | publik | Login: access token (JWT) di body, refresh token di cookie |
| POST | `/api/auth/refresh` | cookie | Tukar refresh token dengan access token baru (token diganti) |
| POST | `/api/auth/logout` | cookie | Cabut refresh token dan hapus cookie |
| GET | `/api/auth/me` | login | Profil pengguna |
| GET | `/api/categories` | publik | Daftar kategori |
| POST / PUT / DELETE | `/api/categories`, `/api/categories/:id` | login | Kelola kategori |
| GET | `/api/articles?page=&limit=&category=&q=` | publik | Daftar artikel terbit |
| GET | `/api/articles/:slug` | publik | Detail artikel terbit |
| POST | `/api/articles/:slug/views` | publik | Tambah hitungan views |
| GET | `/api/admin/articles?status=&page=&q=` | login | Semua artikel (termasuk draf) |
| GET / POST / PUT / DELETE | `/api/admin/articles`, `/api/admin/articles/:id` | login | Kelola artikel |

Endpoint berakses "login" memerlukan header `Authorization: Bearer <accessToken>`.

## Alur login (access token + refresh token)

1. `POST /auth/login` mengembalikan `accessToken` (JWT, 15 menit) di body, dan menyimpan refresh token (7 hari) di cookie `httpOnly` bernama `refreshToken`.
2. Frontend memakai access token di header `Authorization` dan menyimpannya di memori (bukan localStorage).
3. Saat access token habis (respons 401), frontend memanggil `POST /auth/refresh` dengan `credentials: "include"`, lalu mengulang request.
4. Setiap refresh menghasilkan refresh token baru, dan yang lama langsung tidak berlaku (rotation). Jika token lama dipakai lagi, semua sesi pengguna itu dicabut.
5. Di database hanya tersimpan hash refresh token (tabel `refresh_tokens`).

Untuk fetch dari frontend: `fetch(url, { credentials: "include" })`. Jika frontend dan API berada di domain yang berbeda saat produksi, cookie perlu `sameSite: "none"` (lihat `auth.controller.js`).

Contoh:

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@blanc.id","password":"blanc123"}'
```

## Keamanan

- **Rate limit**: 300 request/15 menit per IP untuk seluruh API, 10 percobaan/15 menit untuk login.
- **CORS**: hanya origin di `CORS_ORIGIN` yang diizinkan.
- Kata sandi disimpan sebagai hash bcrypt, query memakai parameter `?` (anti SQL injection), header keamanan lewat `helmet`.
- Jalankan `npm run key:generate` untuk membuat `JWT_SECRET` baru, dan ganti kata sandi admin di `database/seeders/01_users.js` sebelum deploy.
