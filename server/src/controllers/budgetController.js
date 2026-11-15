const prisma = require('../utils/prisma');

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id)) throw badRequest('ID tidak valid');
  return id;
}

function checkMonth(month) {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw badRequest('Format month harus YYYY-MM');
  }
}

function checkAmount(amount) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw badRequest('Nominal harus bilangan bulat lebih dari 0');
  }
}

function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  return {
    gte: new Date(Date.UTC(y, m - 1, 1)),
    lt: new Date(Date.UTC(y, m, 1)),
  };
}

async function getAll(req, res, next) {
  try {
    const where = {};
    if (req.query.month) {
      checkMonth(req.query.month);
      where.month = req.query.month;
    }

    const budgets = await prisma.budget.findMany({
      where,
      include: { category: true },
      orderBy: [{ month: 'desc' }, { id: 'asc' }],
    });

    const result = await Promise.all(
      budgets.map(async (b) => {
        const agg = await prisma.transaction.aggregate({
          where: {
            categoryId: b.categoryId,
            type: 'expense',
            date: monthRange(b.month),
          },
          _sum: { amount: true },
        });
        const used = agg._sum.amount || 0;
        return { ...b, used, remaining: b.amount - used };
      })
    );

    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { month, amount, categoryId } = req.body;
    checkMonth(month);
    checkAmount(amount);
    if (!Number.isInteger(categoryId)) throw badRequest('categoryId wajib diisi');

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw badRequest('Kategori tidak ditemukan');
    if (category.type !== 'expense') {
      throw badRequest('Budget hanya untuk kategori expense');
    }

    const data = await prisma.budget.create({
      data: { month, amount, categoryId },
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
    checkAmount(req.body.amount);
    const data = await prisma.budget.update({
      where: { id },
      data: { amount: req.body.amount },
      include: { category: true },
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await prisma.budget.delete({ where: { id: parseId(req.params.id) } });
    res.json({ message: 'Budget dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, create, update, remove };
