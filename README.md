# FinTrack

Aplikasi web **Personal Finance Management** untuk mencatat pemasukan, pengeluaran, anggaran, akun, dan target keuangan. Berjalan lokal di laptop, datanya tersimpan di satu file SQLite, dan bisa dibuka dari HP lewat jaringan privat Tailscale.

> Dibangun dari nol sebagai proyek belajar full-stack JavaScript: React + Express + Prisma + SQLite.

## Fitur

| Area | Isi |
|---|---|
| Dashboard | Total saldo, pemasukan, pengeluaran, grafik bulanan, transaksi terbaru |
| Transaksi | Tambah, edit, hapus; filter tanggal, jenis, kategori; pencarian nama |
| Kategori | Dipisah pemasukan/pengeluaran, dengan ikon emoji |
| Anggaran | Batas per kategori per bulan, progres terpakai dan sisa |
| Laporan | Ringkasan periode, grafik bulanan, ringkasan per kategori |
| Akun | Banyak akun (Tunai, Bank, E-wallet), saldo awal, transfer antar akun |
| Target | Target tabungan dengan setoran, progres, dan perkiraan per bulan |
| Cadangan | Backup dan restore database dari antarmuka |
| Keamanan | Login PIN, sesi cookie 30 hari, pembatasan percobaan salah |
| Tampilan | Responsive (HP), dark mode, navigasi laci di HP |

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React, Vite, Tailwind CSS v4, React Router, Axios, Recharts |
| Backend | Node.js, Express |
| Database | SQLite, Prisma ORM 6.19.3 (dengan migrations) |
| Akses jarak jauh | Tailscale (Serve, hanya untuk perangkat sendiri) |
| Lingkungan | Linux Mint, Git, systemd (auto-start) |

## Prinsip desain

- **Nominal Rupiah disimpan sebagai integer** (menghindari kesalahan floating point).
- **Saldo tidak disimpan, tapi dihitung** dari saldo awal, transaksi, dan transfer.
- Transfer antar akun **bukan** pemasukan atau pengeluaran, jadi total saldo tidak berubah.
- Setoran target hanya mencatat progres, **tidak** mengurangi saldo akun.
- Validasi dilakukan di backend; frontend hanya menampilkan pesannya.

## Struktur folder

```
fintrack/
├── client/                  # Frontend (React + Vite)
│   └── src/
│       ├── api/             # Axios + pengambil pesan error
│       ├── components/      # Modal, ToastProvider, EmojiPicker, AuthGate
│       ├── layouts/         # MainLayout (sidebar, header, tema)
│       ├── pages/           # Dashboard, Transactions, Categories, Budgets,
│       │                    # Reports, Accounts, Goals, Backup
│       └── utils/           # format Rupiah dan tanggal
├── server/                  # Backend (Express + Prisma)
│   ├── prisma/              # schema.prisma, migrations/, dev.db (tidak di-commit)
│   ├── src/
│   │   ├── routes/          # alamat endpoint
│   │   ├── controllers/     # penerima request, validasi
│   │   ├── middlewares/     # errorHandler, requireAuth
│   │   ├── utils/           # prisma, helpers, auth
│   │   └── server.js
│   ├── set-pin.js           # mengatur PIN
│   └── auth.json            # hash PIN (tidak di-commit)
├── start-fintrack.sh        # membuka aplikasi (menyalakan server bila perlu)
├── stop-fintrack.sh         # menghentikan server (mode manual)
├── backup-fintrack.sh       # backup dev.db dari terminal
└── README.md
```

## Instalasi

Prasyarat: **Node.js 20.19 atau lebih baru** (disarankan lewat [nvm](https://github.com/nvm-sh/nvm)), npm, dan Git.

```bash
git clone <URL-REPO> fintrack
cd fintrack

# Backend
cd server
npm install
cp /dev/null .env        # lalu isi sesuai bagian "Konfigurasi" di bawah
npx prisma migrate deploy
node set-pin.js          # atur PIN (minimal 6 karakter)

# Frontend
cd ../client
npm install
npm run build
```

Setelah login pertama, buka menu **Akun** dan buat minimal satu akun (misalnya `Tunai`). Transaksi membutuhkan akun.

## Konfigurasi

File `server/.env`:

```
PORT=3000
DATABASE_URL="file:./dev.db"
```

| Variabel | Fungsi | Bawaan |
|---|---|---|
| `PORT` | Port server | `3000` |
| `DATABASE_URL` | Lokasi file SQLite (relatif terhadap folder `prisma`) | `file:./dev.db` |
| `FINTRACK_BACKUP_DIR` | Folder backup (opsional) | `~/FinTrack-Backup` |

File `.env`, `auth.json`, dan `*.db` sudah masuk `.gitignore`. **Jangan pernah di-commit.**

## Menjalankan

### Mode produksi lokal (satu server, satu port)

```bash
cd client && npm run build      # setiap selesai mengubah frontend
cd ../server && npm start
```

Buka `http://localhost:3000`. Express menyajikan API sekaligus hasil build frontend.

### Mode pengembangan (dua terminal)

```bash
# Terminal 1
cd server && npm run dev        # nodemon, restart otomatis, port 3000

# Terminal 2
cd client && npm run dev        # Vite, port 5173 (proxy /api ke port 3000)
```

Buka `http://localhost:5173`.

### Auto-start (systemd, Linux)

Server dijalankan sebagai layanan pengguna, menyala sendiri saat laptop hidup dan restart bila crash.

```bash
APP="$HOME/path/ke/fintrack"
NODE_BIN="$(command -v node)"
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/fintrack.service << EOF
[Unit]
Description=FinTrack
After=network.target

[Service]
WorkingDirectory=$APP/server
ExecStartPre=-"$APP/backup-fintrack.sh"
ExecStart=$NODE_BIN src/server.js
Restart=on-failure
RestartSec=3

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now fintrack
sudo loginctl enable-linger "$USER"   # menyala walau belum login
```

| Kebutuhan | Perintah |
|---|---|
| Restart (setelah ubah kode backend) | `systemctl --user restart fintrack` |
| Berhenti | `systemctl --user stop fintrack` |
| Lihat log | `journalctl --user -u fintrack -n 30 --no-pager` |

Jika versi Node diganti (nvm), buat ulang file layanan agar jalur `NODE_BIN` terbaru terbaca.

## Akses dari HP (Tailscale)

Server tetap hanya mendengarkan `127.0.0.1`. Tailscale meneruskan permintaan dari perangkat di tailnet sendiri lewat HTTPS.

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
sudo tailscale serve --bg 3000
tailscale serve status        # menampilkan alamat https://<perangkat>.<tailnet>.ts.net
```

- Pasang aplikasi Tailscale di HP dan masuk dengan akun yang sama; aktifkan verifikasi dua langkah di akun itu.
- **Jangan memakai `tailscale funnel`**, karena itu membuka alamat ke seluruh internet.
- Laptop harus menyala dan online agar HP bisa mengakses.

## Keamanan

- Semua endpoint `/api` (kecuali `/api/health` dan `/api/auth/*`) memerlukan sesi login.
- PIN disimpan sebagai hash (scrypt) di `server/auth.json`, terpisah dari database. Restore backup tidak mengubah PIN.
- Sesi berupa cookie bertanda tangan (`HttpOnly`, `SameSite=Lax`, berlaku 30 hari).
- 5 kali PIN salah mengunci login selama 5 menit.
- Mengganti PIN: jalankan `node set-pin.js` lagi. Semua perangkat otomatis keluar.
- Error server (500) tidak membocorkan detail ke klien; detailnya hanya ada di log.

## Backup dan restore

- **Dari antarmuka:** menu **Cadangan** → *Backup sekarang*, atau *Restore* pada salah satu backup.
- **Dari terminal:** `./backup-fintrack.sh`
- Lokasi: `~/FinTrack-Backup`, menyimpan 30 backup terakhir. Backup otomatis dibuat setiap server menyala.
- Sebelum restore, kondisi saat ini otomatis dibackup dulu, jadi restore bisa dibatalkan.
- **Restore backup lama:** backup terikat versi schema. Setelah memulihkan backup yang dibuat sebelum sebuah migration, jalankan:

  ```bash
  cd server && npx prisma migrate deploy
  systemctl --user restart fintrack
  ```

- Backup di laptop yang sama tidak menolong bila laptop rusak. Salin folder backup ke flashdisk atau cloud secara berkala.

## Arsitektur database

```
Category 1───* Transaction *───1 Account
Category 1───* Budget
Account  1───* Transfer (asal)     Account 1───* Transfer (tujuan)
Goal     1───* GoalDeposit
```

| Tabel | Kolom utama |
|---|---|
| Category | `name`, `type` (income/expense), `icon`; unik per (`name`, `type`) |
| Transaction | `name`, `amount` (int), `type`, `date`, `description`, `categoryId`, `accountId` |
| Budget | `month` (`YYYY-MM`), `amount`, `categoryId`; unik per (`categoryId`, `month`) |
| Account | `name` (unik), `icon`, `initialBalance` |
| Transfer | `fromAccountId`, `toAccountId`, `amount`, `date`, `note` |
| Goal | `name`, `icon`, `target`, `deadline` |
| GoalDeposit | `goalId`, `amount`, `date`, `note` (ikut terhapus bila Goal dihapus) |

Perhitungan saldo akun: `initialBalance + pemasukan - pengeluaran + transfer masuk - transfer keluar`.

## Dokumentasi API

Semua endpoint berawalan `/api`. Respons dan error berformat JSON; error berbentuk `{ "error": "pesan" }`.

| Metode | Endpoint | Fungsi |
|---|---|---|
| GET | `/health` | Cek server (tanpa login) |
| GET | `/auth/status` | Status konfigurasi PIN dan sesi |
| POST | `/auth/login` | Masuk (`{ "pin": "..." }`) |
| POST | `/auth/logout` | Keluar |
| GET/POST | `/categories` | Daftar (`?type=`), buat |
| GET/PUT/DELETE | `/categories/:id` | Detail, ubah, hapus (ditolak bila dipakai transaksi) |
| GET/POST | `/transactions` | Daftar dengan filter `type`, `categoryId`, `accountId`, `startDate`, `endDate`, `search`; buat |
| GET/PUT/DELETE | `/transactions/:id` | Detail, ubah, hapus |
| GET | `/summary` | Total pemasukan, pengeluaran, saldo (`?month=YYYY-MM`) |
| GET | `/summary/monthly` | Pemasukan dan pengeluaran per bulan |
| GET | `/summary/by-category` | Total per kategori (`?month=`) |
| GET/POST | `/budgets` | Daftar dengan `used` dan `remaining` (`?month=`), buat |
| PUT/DELETE | `/budgets/:id` | Ubah nominal, hapus |
| GET/POST | `/accounts` | Daftar dengan `balance`, buat |
| PUT/DELETE | `/accounts/:id` | Ubah, hapus (ditolak bila punya transaksi atau transfer) |
| GET/POST | `/transfers` | Riwayat, buat |
| DELETE | `/transfers/:id` | Hapus |
| GET/POST | `/goals` | Daftar dengan `saved`, `remaining`, `done`; buat |
| PUT/DELETE | `/goals/:id` | Ubah, hapus |
| POST | `/goals/:id/deposits` | Tambah setoran |
| DELETE | `/goals/deposits/:depositId` | Hapus setoran |
| GET/POST | `/backups` | Daftar backup, buat backup |
| POST | `/backups/restore` | Pulihkan (`{ "name": "dev_YYYY-MM-DD_HHMMSS.db" }`) |

Contoh:

```bash
curl -X POST localhost:3000/api/auth/login -c cookie.txt \
  -H "Content-Type: application/json" -d '{"pin":"PIN-ANDA"}'

curl -b cookie.txt -X POST localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"name":"Makan siang","amount":25000,"type":"expense","date":"2026-11-22","categoryId":1,"accountId":1}'
```

Aturan validasi penting: nominal harus bilangan bulat lebih dari 0, tipe transaksi harus sama dengan tipe kategori, budget hanya untuk kategori pengeluaran, transfer tidak boleh ke akun yang sama.

## Pemecahan masalah

| Gejala | Penyebab umum | Perbaikan |
|---|---|---|
| `Failed to connect` / `ERR_CONNECTION_REFUSED` | Server mati | `systemctl --user status fintrack`, lalu `journalctl --user -u fintrack -n 30` |
| `Endpoint tidak ditemukan` untuk route baru | Server lama masih jalan | `systemctl --user restart fintrack` |
| `Cannot find module '...'` | File salah nama atau salah folder | Cek nama persis dan lokasi file (contoh: `authRoutes.js`, bukan `authRoute.js`) |
| `EOF is not defined`, `npm is not defined` | Teks perintah terminal ikut tertempel ke file kode | `grep -rn "EOF\|npm " src/` lalu hapus barisnya |
| Layar putih setelah build | Error JavaScript di browser | Buka Console (F12), baca pesan merahnya |
| `Cannot apply unknown utility class` | Find & Replace mengubah definisi class di `index.css` | Kembalikan blok `@layer components` di `index.css` |
| `npm run build` gagal "package.json tidak ditemukan" | Dijalankan di folder induk | Jalankan dari `client/` |
| Setelah restore: `table Account does not exist` | Backup dibuat sebelum migration | `npx prisma migrate deploy`, restart server |
| `Terjadi kesalahan server` | Error internal disembunyikan dari klien | Baca log: `journalctl --user -u fintrack` |
| `Belum ada akun` saat tambah transaksi | Database baru tanpa akun | Buat akun di menu Akun |
| Teks halaman berubah sendiri (mis. "Dasbor") | Terjemahan otomatis browser | Matikan terjemahan untuk situs ini |
| Tidak bisa dibuka dari HP | Laptop tidur/mati, atau Tailscale HP mati | Pastikan keduanya aktif, `tailscale status` |
| Lupa PIN | - | `cd server && node set-pin.js` |
| Port 3000 sudah dipakai | Proses lama | `lsof -i :3000`, hentikan prosesnya |

Kebiasaan yang mencegah banyak masalah:
- Cek **nama file di tab VS Code** sebelum menempel kode, dan tempel kodenya saja tanpa baris `cat`/`EOF`.
- Setelah mengubah frontend: `npm run build`, lalu `Ctrl+Shift+R`.
- Setelah mengubah backend atau migration: restart layanan.
- Sebelum mengubah schema: backup dulu.
- Selalu cek `pwd` sebelum menjalankan `npm`.

## Pengembangan lanjutan

Ide yang belum dikerjakan: tombol Restore yang otomatis menjalankan `migrate deploy`, ekspor CSV, transaksi berulang, filter bulan di Dashboard, pagination transaksi, PWA (pasang di layar utama HP), dan memindahkan server ke perangkat yang selalu menyala (Raspberry Pi atau mini PC) agar tidak bergantung pada laptop.

## Screenshot

Tambahkan di `docs/screenshots/` lalu rujuk di sini:

- Dashboard (terang dan gelap)
- Transaksi, Akun, Target, Cadangan
- Tampilan HP (menu laci)

## Lisensi

Proyek pribadi untuk belajar. Gunakan dan ubah sesuka hati.
