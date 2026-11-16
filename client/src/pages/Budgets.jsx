import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { formatRupiah } from '../utils/format'
import { useToast } from '../components/ToastProvider'

const currentMonth = () => new Date().toISOString().slice(0, 7)

function Budgets() {
  const toast = useToast()
  const [month, setMonth] = useState(currentMonth())
  const [budgets, setBudgets] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ categoryId: '', amount: '' })
  const [formError, setFormError] = useState('')

  async function load() {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/budgets', { params: { month } })
      setBudgets(res.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api
      .get('/categories', { params: { type: 'expense' } })
      .then((res) => setCategories(res.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (month) load()
  }, [month])

  function openAdd() {
    setEditing(null)
    setForm({ categoryId: '', amount: '' })
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(b) {
    setEditing(b)
    setForm({ categoryId: String(b.categoryId), amount: String(b.amount) })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/budgets/${editing.id}`, { amount: Number(form.amount) })
      } else {
        await api.post('/budgets', {
          month,
          amount: Number(form.amount),
          categoryId: Number(form.categoryId),
        })
      }
      setModalOpen(false)
      toast(editingId ? 'Berhasil diperbarui' : 'Berhasil ditambahkan')
      load()
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  }

  async function handleDelete(b) {
    if (!window.confirm(`Hapus anggaran "${b.category.icon} ${b.category.name}"?`)) return
    try {
      await api.delete(`/budgets/${b.id}`)
      toast('Berhasil dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0)
  const totalUsed = budgets.reduce((s, b) => s + b.used, 0)

  function barColor(pct) {
    if (pct > 100) return 'bg-red-600'
    if (pct >= 80) return 'bg-yellow-500'
    return 'bg-green-600'
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Anggaran</h2>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <button
            onClick={openAdd}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Tambah
          </button>
        </div>
      </div>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && budgets.length === 0 && (
        <p className="rounded-xl border bg-white p-6 text-center text-gray-400">
          Belum ada anggaran untuk bulan ini.
        </p>
      )}

      {!loading && !error && budgets.length > 0 && (
        <>
          <div className="mb-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Total Anggaran</p>
              <p className="mt-1 text-xl font-bold text-blue-600">{formatRupiah(totalBudget)}</p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Terpakai</p>
              <p className="mt-1 text-xl font-bold text-red-600">{formatRupiah(totalUsed)}</p>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <p className="text-sm text-gray-500">Sisa</p>
              <p className="mt-1 text-xl font-bold text-green-600">
                {formatRupiah(totalBudget - totalUsed)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {budgets.map((b) => {
              const pct = Math.round((b.used / b.amount) * 100)
              return (
                <div key={b.id} className="rounded-xl border bg-white p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium">{b.category.name}</span>
                    <span className="space-x-3 text-sm">
                      <button onClick={() => openEdit(b)} className="text-blue-600 hover:underline">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(b)} className="text-red-600 hover:underline">
                        Hapus
                      </button>
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className={`h-full ${barColor(pct)}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-sm text-gray-600">
                    <span>
                      {formatRupiah(b.used)} / {formatRupiah(b.amount)} ({pct}%)
                    </span>
                    <span className={b.remaining < 0 ? 'font-medium text-red-600' : ''}>
                      {b.remaining < 0 ? 'Lebih ' : 'Sisa '}
                      {formatRupiah(Math.abs(b.remaining))}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {modalOpen && (
        <Modal
          title={editing ? 'Edit Anggaran' : 'Tambah Anggaran'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Kategori</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                disabled={!!editing}
                className="w-full rounded-lg border px-3 py-2 disabled:bg-gray-100"
              >
                <option value="">Pilih kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Batas (Rp) untuk {month}</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
                placeholder="1500000"
                autoFocus
              />
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
              >
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default Budgets