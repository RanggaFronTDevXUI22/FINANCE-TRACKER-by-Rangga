function notFound(req, res) {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Data sudah ada (duplikat)' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Data tidak ditemukan' });
  }

  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Terjadi kesalahan server' });
}

module.exports = { notFound, errorHandler };
