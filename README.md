# Blanc Backend

REST API untuk Blanc: **Node.js + Express 5 + MySQL/MariaDB**.

## Menjalankan

Prasyarat: Node.js 20+, MySQL atau MariaDB yang sedang berjalan.

```bash
cd backend
npm install
cp .env.example .env      # lalu isi DB_* dan JWT_SECRET
npm run db:migrate        # membuat database dan tabel
npm run db:seed           # membuat akun admin dan kategori awal
npm run dev               # http://localhost:4000/api
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan dengan auto-restart saat file berubah |
| `npm start` | Jalankan untuk produksi |
| `npm run db:migrate` | Buat database dan tabel dari `database/schema.sql` |
| `npm run db:seed` | Isi akun admin dan kategori (aman diulang) |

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
└─ scripts/             # migrate, seed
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
- Ganti `JWT_SECRET` dan kata sandi admin sebelum deploy.
