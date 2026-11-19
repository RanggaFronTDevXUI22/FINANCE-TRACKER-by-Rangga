const prisma = require('../utils/prisma');
const { badRequest, parseId } = require('../utils/helpers');

function validate(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw badRequest('Nama akun wajib diisi');
  const icon = typeof body.icon === 'string' ? body.icon.trim() : '';
  if (icon.length > 16) throw badRequest('Ikon terlalu panjang');
  const initialBalance = body.initialBalance === undefined ? 0 : body.initialBalance;
  if (!Number.isInteger(initialBalance)) {
    throw badRequest('Saldo awal harus bilangan bulat');
  }
  return { name, icon, initialBalance };
}

async function getAll(req, res, next) {
  try {
    const [accounts, tx, out, inn] = await Promise.all([
      prisma.account.findMany({ orderBy: { id: 'asc' } }),
      prisma.transaction.groupBy({ by: ['accountId', 'type'], _sum: { amount: true } }),
      prisma.transfer.groupBy({ by: ['fromAccountId'], _sum: { amount: true } }),
      prisma.transfer.groupBy({ by: ['toAccountId'], _sum: { amount: true } }),
    ]);

    const sumTx = (id, t) =>
      tx.find((r) => r.accountId === id && r.type === t)?._sum.amount || 0;
    const sumOut = (id) => out.find((r) => r.fromAccountId === id)?._sum.amount || 0;
    const sumIn = (id) => inn.find((r) => r.toAccountId === id)?._sum.amount || 0;

    res.json(
      accounts.map((a) => ({
        ...a,
        balance:
          a.initialBalance + sumTx(a.id, 'income') - sumTx(a.id, 'expense') + sumIn(a.id) - sumOut(a.id),
      }))
    );
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await prisma.account.create({ data: validate(req.body) });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = await prisma.account.update({
      where: { id: parseId(req.params.id) },
      data: validate(req.body),
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const [txCount, trCount] = await Promise.all([
      prisma.transaction.count({ where: { accountId: id } }),
      prisma.transfer.count({
        where: { OR: [{ fromAccountId: id }, { toAccountId: id }] },
      }),
    ]);
    if (txCount > 0 || trCount > 0) {
      throw badRequest('Akun masih punya transaksi atau transfer, tidak bisa dihapus');
    }
    await prisma.account.delete({ where: { id } });
    res.json({ message: 'Akun dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, create, update, remove };