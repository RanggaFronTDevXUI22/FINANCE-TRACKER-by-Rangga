const prisma = require('../utils/prisma');
const { badRequest, parseId } = require('../utils/helpers');

const include = { fromAccount: true, toAccount: true };

async function getAll(req, res, next) {
  try {
    const data = await prisma.transfer.findMany({
      include,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { fromAccountId, toAccountId, amount, date, note } = req.body;
    if (!Number.isInteger(fromAccountId) || !Number.isInteger(toAccountId)) {
      throw badRequest('Akun asal dan tujuan wajib diisi');
    }
    if (fromAccountId === toAccountId) {
      throw badRequest('Akun asal dan tujuan tidak boleh sama');
    }
    if (!Number.isInteger(amount) || amount <= 0) {
      throw badRequest('Nominal harus bilangan bulat lebih dari 0');
    }
    const d = new Date(date);
    if (!date || isNaN(d.getTime())) throw badRequest('Tanggal tidak valid');

    const found = await prisma.account.count({
      where: { id: { in: [fromAccountId, toAccountId] } },
    });
    if (found !== 2) throw badRequest('Akun tidak ditemukan');

    const data = await prisma.transfer.create({
      data: {
        fromAccountId,
        toAccountId,
        amount,
        date: d,
        note: typeof note === 'string' && note.trim() ? note.trim() : null,
      },
      include,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await prisma.transfer.delete({ where: { id: parseId(req.params.id) } });
    res.json({ message: 'Transfer dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, create, remove };