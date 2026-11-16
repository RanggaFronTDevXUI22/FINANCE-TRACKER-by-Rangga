
const prisma = require('../utils/prisma');

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function monthRange(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw badRequest('Format month harus YYYY-MM');
  }
  const [y, m] = month.split('-').map(Number);
  return {
    gte: new Date(Date.UTC(y, m - 1, 1)),
    lt: new Date(Date.UTC(y, m, 1)),
  };
}

async function getSummary(req, res, next) {
  try {
    const where = {};
    if (req.query.month) where.date = monthRange(req.query.month);

    const rows = await prisma.transaction.groupBy({
      by: ['type'],
      where,
      _sum: { amount: true },
    });

    const sum = (t) => rows.find((r) => r.type === t)?._sum.amount || 0;
    const income = sum('income');
    const expense = sum('expense');

    res.json({ income, expense, balance: income - expense });
  } catch (err) {
    next(err);
  }
}

async function getMonthly(req, res, next) {
  try {
    const rows = await prisma.transaction.findMany({
      select: { date: true, type: true, amount: true },
      orderBy: { date: 'asc' },
    });

    const map = {};
    for (const r of rows) {
      const key = r.date.toISOString().slice(0, 7);
      if (!map[key]) map[key] = { month: key, income: 0, expense: 0 };
      map[key][r.type] += r.amount;
    }

    res.json(Object.values(map));
  } catch (err) {
    next(err);
  }
}

async function getByCategory(req, res, next) {
  try {
    const where = {};
    if (req.query.month) where.date = monthRange(req.query.month);
    const rows = await prisma.transaction.groupBy({
      by: ['categoryId', 'type'],
      where,
      _sum: { amount: true },
    });

    const categories = await prisma.category.findMany();
    const nameOf = Object.fromEntries(categories.map((c) => [c.id, c]));

    const result = rows
      .map((r) => ({
        categoryId: r.categoryId,
        name: nameOf[r.categoryId].name,
        icon: nameOf[r.categoryId].icon,
        type: r.type,
        total: r._sum.amount || 0,
      }))
      .sort((a, b) => b.total - a.total);

    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { getSummary, getMonthly, getByCategory };