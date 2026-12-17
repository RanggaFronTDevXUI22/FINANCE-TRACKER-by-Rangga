const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const prisma = require('../utils/prisma');
const { badRequest } = require('../utils/helpers');

const SERVER_DIR = path.join(__dirname, '../..');
const BACKUP_DIR =
  process.env.FINTRACK_BACKUP_DIR || path.join(os.homedir(), 'FinTrack-Backup');
const NAME_RE = /^dev_\d{4}-\d{2}-\d{2}_\d{6}\.db$/;
const KEEP = 30;

function dbPath() {
  const url = (process.env.DATABASE_URL || 'file:./dev.db').replace(/^"|"$/g, '');
  const p = url.replace(/^file:/, '');
  if (path.isAbsolute(p)) return p;

  const fromServer = path.resolve(SERVER_DIR, p);
  const fromPrisma = path.resolve(SERVER_DIR, 'prisma', p);
  if (fs.existsSync(fromServer)) return fromServer;
  if (fs.existsSync(fromPrisma)) return fromPrisma;
  return p.startsWith('prisma') || p.startsWith('./prisma') ? fromServer : fromPrisma;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function listFiles() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((n) => NAME_RE.test(n))
    .map((name) => {
      const st = fs.statSync(path.join(BACKUP_DIR, name));
      return { name, size: st.size, createdAt: st.mtime };
    })
    .sort((a, b) => b.name.localeCompare(a.name));
}

async function makeBackup(rotate = true) {
  const sourceDb = dbPath();
  if (!fs.existsSync(sourceDb)) {
    throw new Error(`File database sumber tidak ditemukan: ${sourceDb}`);
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const name = `dev_${stamp()}.db`;
  const outFile = path.join(BACKUP_DIR, name);
  fs.rmSync(outFile, { force: true });

  // Snapshot atomik via node:sqlite tanpa memutus koneksi Prisma yang aktif
  const db = new DatabaseSync(sourceDb);
  try {
    db.exec('PRAGMA busy_timeout = 5000;');
    db.exec(`VACUUM INTO '${outFile.replace(/'/g, "''")}'`);
  } finally {
    db.close();
  }

  if (rotate) {
    listFiles()
      .slice(KEEP)
      .forEach((f) => fs.rmSync(path.join(BACKUP_DIR, f.name), { force: true }));
  }
  return name;
}

function handleBackupError(res, err, fallbackMessage, actionLabel) {
  console.error(`[Backup] ${actionLabel}:`, err);
  const status = err.status || 500;
  const message = status === 500 ? fallbackMessage : err.message;
  res.status(status).json({ error: message });
}

async function list(req, res) {
  try {
    res.json({ dir: BACKUP_DIR, files: listFiles() });
  } catch (err) {
    handleBackupError(res, err, 'Gagal membaca daftar backup. Periksa log server.', 'list');
  }
}

async function create(req, res) {
  try {
    const name = await makeBackup();
    res.status(201).json({ name });
  } catch (err) {
    handleBackupError(
      res,
      err,
      'Gagal membuat backup database. Periksa izin folder backup atau log server.',
      'create'
    );
  }
}

async function restore(req, res) {
  try {
    const { name } = req.body;
    if (typeof name !== 'string' || !NAME_RE.test(name)) {
      throw badRequest('Nama file backup tidak valid');
    }
    const source = path.join(BACKUP_DIR, name);
    if (!fs.existsSync(source)) throw badRequest('File backup tidak ditemukan');

    // pastikan benar-benar file SQLite
    const fd = fs.openSync(source, 'r');
    const head = Buffer.alloc(15);
    fs.readSync(fd, head, 0, 15, 0);
    fs.closeSync(fd);
    if (head.toString('utf8') !== 'SQLite format 3') {
      throw badRequest('File bukan database SQLite yang valid');
    }

    // simpan kondisi sekarang dulu, supaya restore bisa dibatalkan
    const safety = await makeBackup(false);

    if (typeof prisma.$disconnect === 'function') {
      await prisma.$disconnect();
    }
    try {
      const target = dbPath();
      fs.copyFileSync(source, target);
      for (const ext of ['-wal', '-shm', '-journal']) {
        fs.rmSync(target + ext, { force: true });
      }
    } finally {
      if (typeof prisma.$connect === 'function') {
        await prisma.$connect();
      }
    }

    res.json({ message: 'Restore berhasil', safetyBackup: safety });
  } catch (err) {
    handleBackupError(
      res,
      err,
      'Gagal memulihkan database dari backup. Periksa log server.',
      'restore'
    );
  }
}

module.exports = { list, create, restore };