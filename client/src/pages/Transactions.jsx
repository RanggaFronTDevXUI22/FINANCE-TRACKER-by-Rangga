import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { formatRupiah, formatDate, toInputDate } from '../utils/format'
import { useToast } from '../components/ToastProvider'

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  name: '',
  amount: '',
  type: 'expense',
  date: today(),
  categoryId: '',
  description: '',
})

const emptyFilter = {
  search: '',
  type: '',
  categoryId: '',
  startDate: '',
  endDate: '',
}

function Transactions() {
  const toast = useToast()
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [filter, setFilter] = useState(emptyFilter)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [formError, setFormError] = useState('')

  async function load() {
    try {
      setLoading(true)
      setError('')
      const params = {}
      Object.entries(filter).forEach(([k, v]) => {
        if (v) params[k] = v
      })
      const res = await api.get('/transactions', { params })
      setItems(res.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [filter])

  function openAdd() {
    setEditingId(null)
    setForm(emptyForm())
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(t) {
    setEditingId(t.id)
    setForm({
      name: t.name,
      amount: String(t.amount),
      type: t.type,
      date: toInputDate(t.date),
      categoryId: String(t.categoryId),
      description: t.description || '',
    })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payload = {
      name: form.name,
      amount: Number(form.amount),
      type: form.type,
      date: form.date,
      categoryId: Number(form.categoryId),
      description: form.description,
    }
    try {
      if (editingId) {
        await api.put(`/transactions/${editingId}`, payload)
      } else {
        await api.post('/transactions', payload)
      }
      setModalOpen(false)
      toast(editingId ? 'Berhasil diperbarui' : 'Berhasil ditambahkan')
      load()
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  }

  async function handleDelete(t) {
    if (!window.confirm(`Hapus transaksi "${t.name}"?`)) return
    try {
      await api.delete(`/transactions/${t.id}`)
      toast('Berhasil dihapus')
      load()
    } catch (err) {
     toast(getErrorMessage(err), 'error')
    }
  }

  const formCategories = categories.filter((c) => c.type === form.type)

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Transaksi</h2>
        <button
          onClick={openAdd}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Tambah
        </button>
      </div>

      {/* Filter */}
      <div className="mb-4 grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-5">
        <input
          value={filter.search}
          onChange={(e) => setFilter({ ...filter, search: e.target.value })}
          placeholder="Cari nama..."
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <select
          value={filter.type}
          onChange={(e) => setFilter({ ...filter, type: e.target.value })}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">Semua jenis</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>
        <select
          value={filter.categoryId}
          onChange={(e) => setFilter({ ...filter, categoryId: e.target.value })}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filter.startDate}
          onChange={(e) => setFilter({ ...filter, startDate: e.target.value })}
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={filter.endDate}
          onChange={(e) => setFilter({ ...filter, endDate: e.target.value })}
          className="rounded-lg border px-3 py-2 text-sm"
        />
      </div>
      <button
        onClick={() => setFilter(emptyFilter)}
        className="mb-4 text-sm text-blue-600 hover:underline"
      >
        Reset filter
      </button>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <p className="rounded-xl border bg-white p-6 text-center text-gray-400">
          Tidak ada transaksi.
        </p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(t.date)}</td>
                  <td className="px-4 py-3">
                    {t.name}
                    {t.description && (
                      <div className="text-xs text-gray-400">{t.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">{t.category.icon} {t.category.name}</td>
                  <td
                    className={`px-4 py-3 text-right font-medium whitespace-nowrap ${
                      t.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '-'}
                    {formatRupiah(t.amount)}
                  </td>
                  <td className="space-x-3 px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => openEdit(t)} className="text-blue-600 hover:underline">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(t)} className="text-red-600 hover:underline">
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editingId ? 'Edit Transaksi' : 'Tambah Transaksi'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Jenis</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value, categoryId: '' })}
                className="w-full rounded-lg border px-3 py-2"
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Nama</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
                placeholder="mis. Makan siang"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Nominal (Rp)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
                placeholder="25000"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Kategori</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
              >
                <option value="">Pilih kategori</option>
                {formCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Tanggal</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Deskripsi (opsional)</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border px-3 py-2"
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

export default Transactions