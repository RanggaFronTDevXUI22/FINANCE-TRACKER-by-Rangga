const fs = require('fs');
const os = require('os');
const path = require('path');
const prisma = require('../utils/prisma');
const { badRequest } = require('../utils/helpers');

const DB_FILE = path.join(__dirname, '../../prisma/dev.db');
const BACKUP_DIR =
  process.env.FINTRACK_BACKUP_DIR || path.join(os.homedir(), 'FinTrack-Backup');
const NAME_RE = /^dev_\d{4}-\d{2}-\d{2}_\d{6}\.db$/;
const KEEP = 30;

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
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const name = `dev_${stamp()}.db`;
  const target = path.join(BACKUP_DIR, name).replace(/'/g, "''");
  await prisma.$executeRawUnsafe(`VACUUM INTO '${target}'`);
  if (rotate) {
    listFiles()
      .slice(KEEP)
      .forEach((f) => fs.rmSync(path.join(BACKUP_DIR, f.name), { force: true }));
  }
  return name;
}

async function list(req, res, next) {
  try {
    res.json({ dir: BACKUP_DIR, files: listFiles() });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const name = await makeBackup();
    res.status(201).json({ name });
  } catch (err) {
    next(err);
  }
}

async function restore(req, res, next) {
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

    await prisma.$disconnect();
    fs.copyFileSync(source, DB_FILE);
    for (const ext of ['-wal', '-shm', '-journal']) {
      fs.rmSync(DB_FILE + ext, { force: true });
    }

    res.json({ message: 'Restore berhasil', safetyBackup: safety });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, restore };