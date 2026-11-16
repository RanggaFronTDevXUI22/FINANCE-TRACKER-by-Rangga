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
import { formatRupiah } from '../utils/format'

function Reports() {
  const [month, setMonth] = useState('')
  const [summary, setSummary] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [byCategory, setByCategory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setError('')
        const params = month ? { month } : {}
        const [s, m, c] = await Promise.all([
          api.get('/summary', { params }),
          api.get('/summary/monthly'),
          api.get('/summary/by-category', { params }),
        ])
        setSummary(s.data)
        setMonthly(m.data)
        setByCategory(c.data)
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [month])

  function renderCategoryList(title, type, color) {
    const items = byCategory.filter((c) => c.type === type)
    const total = items.reduce((s, c) => s + c.total, 0)
    return (
      <div className="rounded-xl border bg-white p-4">
        <h3 className="mb-3 font-semibold">{title}</h3>
        {items.length === 0 ? (
          <p className="text-sm text-gray-400">Belum ada data.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((c) => {
              const pct = total ? Math.round((c.total / total) * 100) : 0
              return (
                <li key={c.categoryId}>
                  <div className="flex justify-between text-sm">
                    <span>{c.icon} {c.name}</span>
                    <span className="font-medium">
                      {formatRupiah(c.total)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                    <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Laporan</h2>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          {month && (
            <button onClick={() => setMonth('')} className="text-sm text-blue-600 hover:underline">
              Semua periode
            </button>
          )}
        </div>
      </div>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && summary && (
        <>
          <p className="text-sm text-gray-500">
            Periode: {month ? month : 'Semua waktu'}
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Pemasukan</p>
              <p className="mt-1 text-xl font-bold text-green-600">{formatRupiah(summary.income)}</p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Pengeluaran</p>
              <p className="mt-1 text-xl font-bold text-red-600">{formatRupiah(summary.expense)}</p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Saldo</p>
              <p className="mt-1 text-xl font-bold text-blue-600">{formatRupiah(summary.balance)}</p>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <h3 className="mb-3 font-semibold">Grafik Bulanan</h3>
            {monthly.length === 0 ? (
              <p className="text-sm text-gray-400">Belum ada data.</p>
            ) : (
              <div className="h-72">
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

          <div className="grid gap-4 md:grid-cols-2">
            {renderCategoryList('Pemasukan per Kategori', 'income', 'bg-green-600')}
            {renderCategoryList('Pengeluaran per Kategori', 'expense', 'bg-red-600')}
          </div>
        </>
      )}
    </div>
  )
}

export default Reports