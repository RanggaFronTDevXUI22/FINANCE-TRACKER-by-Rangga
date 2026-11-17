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

function monthRange(month) {
  checkMonth(month);
  const [y, m] = month.split('-').map(Number);
  return {
    gte: new Date(Date.UTC(y, m - 1, 1)),
    lt: new Date(Date.UTC(y, m, 1)),
  };
}

module.exports = { badRequest, parseId, checkMonth, monthRange };
