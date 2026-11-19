import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { useToast } from '../components/ToastProvider'
import EmojiPicker from '../components/EmojiPicker'

const emptyForm = { name: '', type: 'expense', icon: '' }

function Categories() {
  const toast = useToast()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')

  async function load() {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/categories')
      setCategories(res.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openAdd() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(c) {
    setEditingId(c.id)
    setForm({ name: c.name, type: c.type, icon: c.icon || '' })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, form)
      } else {
        await api.post('/categories', form)
      }
      setModalOpen(false)
      toast(editingId ? 'Berhasil diperbarui' : 'Berhasil ditambahkan')
      load()
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  }

  async function handleDelete(c) {
    if (!window.confirm(`Hapus kategori "${c.name}"?`)) return
    try {
      await api.delete(`/categories/${c.id}`)
      toast('Berhasil dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  function renderGroup(title, type) {
    const items = categories.filter((c) => c.type === type)
    return (
      <div className="card">
        <h3 className="mb-3 font-semibold">{title}</h3>
        {items.length === 0 ? (
          <p className="text-sm text-gray-400">Belum ada kategori.</p>
        ) : (
          <ul className="divide-y">
            {items.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span>{c.icon} {c.name}</span>
                <span className="space-x-3 text-sm">
                  <button onClick={() => openEdit(c)} className="text-blue-600 hover:underline">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(c)} className="text-red-600 hover:underline">
                    Hapus
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Kategori</h2>
        <button
          onClick={openAdd}
          className="btn-primary"
        >
          + Tambah
        </button>
      </div>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="grid gap-4 md:grid-cols-2">
          {renderGroup('Pemasukan', 'income')}
          {renderGroup('Pengeluaran', 'expense')}
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editingId ? 'Edit Kategori' : 'Tambah Kategori'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Nama</label>
              
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input w-full"
                placeholder="mis. Makanan"
                autoFocus
              />
            </div>
            <div>
  <label className="mb-1 block text-sm font-medium">Jenis</label>
  <select
    value={form.type}
    onChange={(e) => setForm({ ...form, type: e.target.value })}
    disabled={!!editingId}
    className="input w-full disabled:opacity-60"
  >
    <option value="expense">Pengeluaran</option>
    <option value="income">Pemasukan</option>
  </select>
</div>
            <div>
      <label className="mb-1 block text-sm font-medium">Ikon (opsional)</label>
      <EmojiPicker value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
    </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-secondary"
              >
                Batal
              </button>
              <button
                type="submit"
                className="btn-primary"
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

export default Categories