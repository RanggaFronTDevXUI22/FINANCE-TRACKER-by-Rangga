require('dotenv').config();
const path = require('path');
const express = require('express');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const categoryRoutes = require('./routes/categoryRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const summaryRoutes = require('./routes/summaryRoutes');
const accountRoutes = require('./routes/accountRoutes');
const transferRoutes = require('./routes/transferRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const backupRoutes = require('./routes/backupRoutes');
const goalRoutes = require('./routes/goalRoutes');
const authRoutes = require('./routes/authRoutes');
const requireAuth = require('./middlewares/requireAuth');

const app = express();
app.set('trust proxy', 'loopback');
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'FinTrack' });
});

app.use('/api/auth', authRoutes);
app.use('/api', requireAuth);

app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/backups', backupRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/auth', authRoutes);

const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});