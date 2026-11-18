import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import api, { getErrorMessage } from '../api/client'
import { formatRupiah, formatDate } from '../utils/format'

function Card({ title, value, color, className = '' }) {
  return (
    <div className={`rounded-xl border bg-white p-3 md:p-4 ${className}`}>
      <p className="text-xs text-gray-500 md:text-sm">{title}</p>
      <p className={`mt-1 text-lg font-bold md:text-xl lg:text-2xl ${color}`}>
        {formatRupiah(value)}
      </p>
    </div>
  )
}

function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [s, m, t] = await Promise.all([
          api.get('/summary'),
          api.get('/summary/monthly'),
          api.get('/transactions'),
        ])
        setSummary(s.data)
        setMonthly(m.data)
        setRecent(t.data.slice(0, 5))
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <p className="text-gray-500">Memuat...</p>
  if (error) return <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Dashboard</h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      <Card title="Total Saldo" value={summary.balance} color="text-blue-600" className="col-span-2 md:col-span-1" />
      <Card title="Total Pemasukan" value={summary.income} color="text-green-600" />
      <Card title="Total Pengeluaran" value={summary.expense} color="text-red-600" />
    </div>

      <div className="rounded-xl border bg-white p-4">
        <h3 className="mb-3 font-semibold">Pemasukan vs Pengeluaran per Bulan</h3>
        {monthly.length === 0 ? (
          <p className="text-sm text-gray-400">Belum ada data.</p>
        ) : (
          <div className="h-56md:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${v / 1000000} jt`} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Legend />
                <Bar dataKey="income" name="Pemasukan" fill="#16a34a" />
                <Bar dataKey="expense" name="Pengeluaran" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-white p-4">
        <h3 className="mb-3 font-semibold">Transaksi Terbaru</h3>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-400">Belum ada transaksi.</p>
        ) : (
          <ul className="divide-y">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-gray-400">
                    {formatDate(t.date)} · {t.category.icon} {t.category.name}
                  </p>
                </div>
                <span
                  className={`font-medium 
                    ${
                    t.type === 'income' ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {t.type === 'income' ? '+' : '-'}
                  {formatRupiah(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default Dashboard