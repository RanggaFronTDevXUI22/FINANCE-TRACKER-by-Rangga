# Skema & Cara Kerja FinTrack + LifeLog (Laptop & HP Termux)

## 1. Arsitektur Aplikasi

**FinTrack** dan **LifeLog** masing-masing berjalan sebagai aplikasi monolith (1 server Express melayani backend API + frontend statis):

- **Frontend (`client/`):** React + Vite + Tailwind.
  - Mode dev (`npm run dev`, port `5173`): *auto-refresh* (HMR) saat file di `client/src/` diubah.
  - Mode production (`npm run build`): menghasilkan folder `client/dist/` yang disajikan langsung oleh Express.
- **Backend (`server/src/server.js`):** Express.js menyediakan endpoint `/api/...` dan menyajikan `client/dist/index.html`.
- **Database (`server/prisma/dev.db`):** SQLite lokal.
  - **Laptop:** memakai `@prisma/client`.
  - **HP Android (Termux):** memakai adapter custom `SqlitePrismaAdapter` (`server/src/utils/prisma.js`) berbasis `node:sqlite` (`DatabaseSync`).
- **Autentikasi:** semua endpoint `/api/*` (kecuali `/api/health` dan `/api/auth/*`) dilindungi PIN (`server/auth.json`) dengan cookie sesi.

---

## 2. Peta Server di Jaringan Tailscale

Saat ini ada **2 server terpisah** yang masing-masing punya file `dev.db` sendiri:

| Lokasi | Proses & Port | Alamat Akses | Database |
| :--- | :--- | :--- | :--- |
| **Laptop (`tama-2009`)** | `systemd`: `fintrack.service` (`3000`) & `lifelog.service` (`3001`) | `https://tama-2009.tail36fab1.ts.net` (FinTrack)<br>`https://tama-2009.tail36fab1.ts.net:8443` (LifeLog) | `dev.db` di **laptop** |
| **HP Termux (`u0_a290`)** | `PM2`: `0 \| fintrack` (`3000`) & `1 \| lifelog` (`3001`) | `http://100.114.132.57:3000` (FinTrack)<br>`http://100.114.132.57:3001` (LifeLog) | `dev.db` di **HP** (`~/apps/<app>/server/prisma/dev.db`) |

> **Catatan penting:** Data yang ditulis di server laptop **tidak otomatis tersinkron** ke server HP karena keduanya memakai file `dev.db` terpisah. Pilih satu server utama (misalnya `http://100.114.132.57:3000` & `:3001` di HP agar tetap aktif 24 jam tanpa menyalakan laptop).

---

## 3. Cara Kerja Sinkronisasi Data

- **FinTrack:** browser membaca dan menulis langsung ke API server (`/api/...`).
- **LifeLog (`client/src/lib/sync.js`):** menyimpan cache jurnal di **IndexedDB browser** (terpisah per origin/alamat URL) agar tetap berjalan saat offline.
  - Saat online / ada perubahan / tab dibuka, `syncNow()` mengirim entri lokal berstatus `pending` (`POST /api/sync/push`), lalu menarik perubahan server sejak `lastPull` (`GET /api/sync/pull`).
  - Jika `dev.db` di server diganti manual dengan data yang lebih lama dari waktu `lastPull`, lakukan **Clear Site Data** di browser sekali agar `lastPull` reset ke awal.

---

## 4. Cara Kerja Backup & Restore

- **LifeLog (`server/src/utils/backup.js`):**
  - Otomatis backup harian saat server menyala (`ensureDailyBackup()`) dan manual lewat menu Cadangan.
  - Lokasi: `~/LifeLog-Backup/lifelog_YYYY-MM-DD_HHMMSS.db` (disimpan 30 file terakhir).
- **FinTrack (`server/src/controllers/backupController.js`):**
  - Manual lewat menu Backup.
  - Lokasi: `~/FinTrack-Backup/dev_YYYY-MM-DD_HHMMSS.db` (disimpan 30 file terakhir).
- **Mekanisme:**
  - **Backup:** memakai `DatabaseSync` (`node:sqlite`) + `PRAGMA busy_timeout = 5000` + `VACUUM INTO` agar menghasilkan snapshot utuh tanpa memutus koneksi Prisma yang aktif.
  - **Restore:** validasi header 15 byte `SQLite format 3` -> buat *safety backup* -> `$disconnect()` -> salin file backup ke `dev.db` + hapus `-wal`/`-shm`/`-journal` -> sambung ulang lewat `$connect()`.

---

## 5. Alur Update Kode (Laptop -> HP Termux)

1. **Edit & build di laptop** (jika ada perubahan di `client/src/`):
   ```bash
   cd client && npm run build
   ```
2. **Commit & push ke GitHub dari laptop:**
   ```bash
   git add -A && git commit -m "pesan commit" && git push origin main
   ```
3. **Update kode di HP via SSH (`ssh -p 8022 u0_a290@100.114.132.57`):**
   Simpan perubahan khusus Termux (`server.js` `0.0.0.0` dan `prisma.js` `SqlitePrismaAdapter`) sebelum `git pull`:
   ```bash
   cd ~/apps/<app>
   git stash push -m "termux-local" -- server/src/server.js server/src/utils/prisma.js
   git pull origin main
   git stash pop
   ```
4. **Kirim hasil build frontend (`client/dist/`) dari terminal laptop** *(karena `dist/` ada di `.gitignore`)*:
   ```bash
   # Di SSH HP: rm -rf ~/apps/<app>/client/dist
   scp -r -P 8022 "/path/ke/<app>/client/dist" u0_a290@100.114.132.57:~/apps/<app>/client/
   ```
5. **Restart server di HP (PM2):**
   ```bash
   pm2 restart <fintrack|lifelog> --update-env && pm2 save
   ```
   *(Jika proses PM2 hilang setelah HP restart, pulihkan dengan `pm2 resurrect`.)*