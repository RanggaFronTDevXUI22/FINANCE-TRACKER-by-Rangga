const prisma = require('../utils/prisma');
const { badRequest, parseId } = require('../utils/helpers');

function parseDate(value, label) {
  const d = new Date(value);
  if (!value || isNaN(d.getTime())) throw badRequest(`${label} tidak valid`);
  return d;
}

function validateGoal(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw badRequest('Nama target wajib diisi');
  const icon = typeof body.icon === 'string' ? body.icon.trim() : '';
  if (icon.length > 16) throw badRequest('Ikon terlalu panjang');
  if (!Number.isInteger(body.target) || body.target <= 0) {
    throw badRequest('Target harus bilangan bulat lebih dari 0');
  }
  const deadline = body.deadline ? parseDate(body.deadline, 'Tenggat') : null;
  return { name, icon, target: body.target, deadline };
}

function withTotals(goal) {
  const saved = goal.deposits.reduce((s, d) => s + d.amount, 0);
  return {
    ...goal,
    saved,
    remaining: Math.max(goal.target - saved, 0),
    done: saved >= goal.target,
  };
}

async function getAll(req, res, next) {
  try {
    const goals = await prisma.goal.findMany({
      include: { deposits: { orderBy: [{ date: 'desc' }, { id: 'desc' }] } },
      orderBy: { id: 'asc' },
    });
    res.json(goals.map(withTotals));
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const goal = await prisma.goal.create({
      data: validateGoal(req.body),
      include: { deposits: true },
    });
    res.status(201).json(withTotals(goal));
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const goal = await prisma.goal.update({
      where: { id: parseId(req.params.id) },
      data: validateGoal(req.body),
      include: { deposits: true },
    });
    res.json(withTotals(goal));
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await prisma.goal.delete({ where: { id: parseId(req.params.id) } });
    res.json({ message: 'Target dihapus' });
  } catch (err) {
    next(err);
  }
}

async function addDeposit(req, res, next) {
  try {
    const goalId = parseId(req.params.id);
    const { amount, date, note } = req.body;
    if (!Number.isInteger(amount) || amount <= 0) {
      throw badRequest('Nominal harus bilangan bulat lebih dari 0');
    }
    const d = parseDate(date, 'Tanggal');
    const exists = await prisma.goal.findUnique({ where: { id: goalId } });
    if (!exists) throw badRequest('Target tidak ditemukan');

    const data = await prisma.goalDeposit.create({
      data: {
        goalId,
        amount,
        date: d,
        note: typeof note === 'string' && note.trim() ? note.trim() : null,
      },
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

async function removeDeposit(req, res, next) {
  try {
    await prisma.goalDeposit.delete({ where: { id: parseId(req.params.depositId) } });
    res.json({ message: 'Setoran dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, create, update, remove, addDeposit, removeDeposit };