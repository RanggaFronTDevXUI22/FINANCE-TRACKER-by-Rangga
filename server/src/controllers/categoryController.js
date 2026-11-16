const prisma = require('../utils/prisma');

const TYPES = ['income', 'expense'];

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function validate(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw badRequest('Nama kategori wajib diisi');
  if (!TYPES.includes(body.type)) {
    throw badRequest('Type harus "income" atau "expense"');
  }
  const icon = typeof body.icon === 'string' ? body.icon.trim() : '';
  if (icon.length > 16) throw badRequest('Ikon terlalu panjang');
  return { name, type: body.type, icon };
}

async function getAll(req, res, next) {
  try {
    const where = TYPES.includes(req.query.type) ? { type: req.query.type } : {};
    const data = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw badRequest('ID tidak valid');
    const data = await prisma.category.findUnique({ where: { id } });
    if (!data) return res.status(404).json({ error: 'Kategori tidak ditemukan' });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await prisma.category.create({ data: validate(req.body) });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw badRequest('ID tidak valid');
    const data = await prisma.category.update({
      where: { id },
      data: validate(req.body),
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw badRequest('ID tidak valid');
    const used = await prisma.transaction.count({ where: { categoryId: id } });
    if (used > 0) {
      throw badRequest('Kategori masih dipakai transaksi, tidak bisa dihapus');
    }
    await prisma.budget.deleteMany({ where: { categoryId: id } });
    await prisma.category.delete({ where: { id } });
    res.json({ message: 'Kategori dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getOne, create, update, remove };
