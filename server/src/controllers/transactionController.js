const prisma = require('../utils/prisma');
const { badRequest, parseId, checkMonth, monthRange } = require('../utils/helpers');

const TYPES = ['income', 'expense'];

async function validate(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw badRequest('Nama transaksi wajib diisi');

  const amount = body.amount;
  if (!Number.isInteger(amount) || amount <= 0) {
    throw badRequest('Nominal harus bilangan bulat lebih dari 0');
  }

  if (!TYPES.includes(body.type)) {
    throw badRequest('Type harus "income" atau "expense"');
  }

  const date = new Date(body.date);
  if (!body.date || isNaN(date.getTime())) {
    throw badRequest('Tanggal tidak valid');
  }

  const categoryId = body.categoryId;
  if (!Number.isInteger(categoryId)) throw badRequest('categoryId wajib diisi');
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw badRequest('Kategori tidak ditemukan');
  if (category.type !== body.type) {
    throw badRequest('Type transaksi harus sama dengan type kategori');
  }

    let accountId = body.accountId;
  if (accountId === undefined || accountId === null || accountId === '') {
    const first = await prisma.account.findFirst({ orderBy: { id: 'asc' } });
    if (!first) throw badRequest('Belum ada akun');
    accountId = first.id;
  }
  if (!Number.isInteger(accountId)) throw badRequest('accountId tidak valid');
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw badRequest('Akun tidak ditemukan');

  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim()
      : null;

   return { name, amount, type: body.type, date, description, categoryId, accountId };
}

async function getAll(req, res, next) {
  try {
    const { type, categoryId, startDate, endDate, search } = req.query;
    const where = {};

    if (req.query.accountId) where.accountId = parseId(req.query.accountId);
    if (TYPES.includes(type)) where.type = type;
    if (categoryId) where.categoryId = parseId(categoryId);
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate + 'T23:59:59.999Z');
    }
    if (search) where.name = { contains: search };

    const data = await prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const data = await prisma.transaction.findUnique({
      where: { id: parseId(req.params.id) },
      include: { category: true },
    });
    if (!data) return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await prisma.transaction.create({
      data: await validate(req.body),
      include: { category: true },
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const data = await prisma.transaction.update({
      where: { id },
      data: await validate(req.body),
      include: { category: true },
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await prisma.transaction.delete({ where: { id: parseId(req.params.id) } });
    res.json({ message: 'Transaksi dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getOne, create, update, remove };
