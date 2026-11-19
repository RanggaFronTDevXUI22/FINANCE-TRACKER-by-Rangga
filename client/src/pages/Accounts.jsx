import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import EmojiPicker from '../components/EmojiPicker'
import { useToast } from '../components/ToastProvider'
import { formatRupiah, formatDate } from '../utils/format'

const today = () => new Date().toISOString().slice(0, 10)
const emptyAccount = { name: '', icon: '', initialBalance: '0' }
const emptyTransfer = () => ({
  fromAccountId: '',
  toAccountId: '',
  amount: '',
  date: today(),
  note: '',
})

function Accounts() {
  const toast = useToast()
  const [accounts, setAccounts] = useState([])
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [accModal, setAccModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [accForm, setAccForm] = useState(emptyAccount)
  const [accError, setAccError] = useState('')

  const [trModal, setTrModal] = useState(false)
  const [trForm, setTrForm] = useState(emptyTransfer())
  const [trError, setTrError] = useState('')

  async function load() {
    try {
      setError('')
      const [a, t] = await Promise.all([api.get('/accounts'), api.get('/transfers')])
      setAccounts(a.data)
      setTransfers(t.data)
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
    setAccForm(emptyAccount)
    setAccError('')
    setAccModal(true)
  }

  function openEdit(a) {
    setEditingId(a.id)
    setAccForm({
      name: a.name,
      icon: a.icon || '',
      initialBalance: String(a.initialBalance),
    })
    setAccError('')
    setAccModal(true)
  }

  async function submitAccount(e) {
    e.preventDefault()
    const payload = {
      name: accForm.name,
      icon: accForm.icon,
      initialBalance: Number(accForm.initialBalance || 0),
    }
    try {
      if (editingId) {
        await api.put(`/accounts/${editingId}`, payload)
      } else {
        await api.post('/accounts', payload)
      }
      setAccModal(false)
      toast(editingId ? 'Berhasil diperbarui' : 'Berhasil ditambahkan')
      load()
    } catch (err) {
      setAccError(getErrorMessage(err))
    }
  }

  async function deleteAccount(a) {
    if (!window.confirm(`Hapus akun "${a.name}"?`)) return
    try {
      await api.delete(`/accounts/${a.id}`)
      toast('Berhasil dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  function openTransfer() {
    setTrForm({
      ...emptyTransfer(),
      fromAccountId: String(accounts[0].id),
      toAccountId: String(accounts[1].id),
    })
    setTrError('')
    setTrModal(true)
  }

  async function submitTransfer(e) {
    e.preventDefault()
    try {
      await api.post('/transfers', {
        fromAccountId: Number(trForm.fromAccountId),
        toAccountId: Number(trForm.toAccountId),
        amount: Number(trForm.amount),
        date: trForm.date,
        note: trForm.note,
      })
      setTrModal(false)
      toast('Transfer berhasil')
      load()
    } catch (err) {
      setTrError(getErrorMessage(err))
    }
  }

  async function deleteTransfer(t) {
    if (!window.confirm('Hapus transfer ini? Saldo kedua akun akan dihitung ulang.')) return
    try {
      await api.delete(`/transfers/${t.id}`)
      toast('Transfer dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  const total = accounts.reduce((s, a) => s + a.balance, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Akun</h2>
        <div className="flex gap-2">
          <button
            onClick={openTransfer}
            disabled={accounts.length < 2}
            className="btn-secondary disabled:opacity-50"
            title={accounts.length < 2 ? 'Butuh minimal 2 akun' : ''}
          >
            ⇄ Transfer
          </button>
          <button onClick={openAdd} className="btn-primary">
            + Tambah
          </button>
        </div>
      </div>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          <div className="card">
            <p className="text-sm text-gray-500">Total semua akun</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">{formatRupiah(total)}</p>
          </div>

          {accounts.length === 0 ? (
            <p className="card text-center text-gray-400">Belum ada akun.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {accounts.map((a) => (
                <div key={a.id} className="card">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">
                        {a.icon} {a.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        Saldo awal {formatRupiah(a.initialBalance)}
                      </p>
                    </div>
                    <span className="space-x-3 text-sm">
                      <button onClick={() => openEdit(a)} className="text-blue-600 hover:underline">
                        Edit
                      </button>
                      <button onClick={() => deleteAccount(a)} className="text-red-600 hover:underline">
                        Hapus
                      </button>
                    </span>
                  </div>
                  <p
                    className={`mt-3 text-2xl font-bold ${
                      a.balance < 0 ? 'text-red-600' : 'text-green-600'
                    }`}
                  >
                    {formatRupiah(a.balance)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <h3 className="mb-3 font-semibold">Riwayat Transfer</h3>
            {transfers.length === 0 ? (
              <p className="text-sm text-gray-400">Belum ada transfer.</p>
            ) : (
              <ul className="divide-y">
                {transfers.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-medium">
                        {t.fromAccount.icon} {t.fromAccount.name} → {t.toAccount.icon}{' '}
                        {t.toAccount.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDate(t.date)}
                        {t.note ? ` · ${t.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{formatRupiah(t.amount)}</span>
                      <button
                        onClick={() => deleteTransfer(t)}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {accModal && (
        <Modal title={editingId ? 'Edit Akun' : 'Tambah Akun'} onClose={() => setAccModal(false)}>
          <form onSubmit={submitAccount} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Nama</label>
              <input
                value={accForm.name}
                onChange={(e) => setAccForm({ ...accForm, name: e.target.value })}
                className="input w-full"
                placeholder="mis. Bank BCA"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Saldo awal (Rp)</label>
              <input
                type="number"
                step="1"
                value={accForm.initialBalance}
                onChange={(e) => setAccForm({ ...accForm, initialBalance: e.target.value })}
                className="input w-full"
              />
              <p className="mt-1 text-xs text-gray-400">
                Saldo saat akun mulai dicatat. Saldo sekarang = saldo awal + transaksi + transfer.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ikon (opsional)</label>
              <EmojiPicker
                value={accForm.icon}
                onChange={(icon) => setAccForm({ ...accForm, icon })}
              />
            </div>
            {accError && <p className="text-sm text-red-600">{accError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAccModal(false)} className="btn-secondary">
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}

      {trModal && (
        <Modal title="Transfer Antar Akun" onClose={() => setTrModal(false)}>
          <form onSubmit={submitTransfer} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Dari akun</label>
              <select
                value={trForm.fromAccountId}
                onChange={(e) => setTrForm({ ...trForm, fromAccountId: e.target.value })}
                className="input w-full"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.name} ({formatRupiah(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ke akun</label>
              <select
                value={trForm.toAccountId}
                onChange={(e) => setTrForm({ ...trForm, toAccountId: e.target.value })}
                className="input w-full"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.name} ({formatRupiah(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Nominal (Rp)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={trForm.amount}
                onChange={(e) => setTrForm({ ...trForm, amount: e.target.value })}
                className="input w-full"
                placeholder="200000"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Tanggal</label>
              <input
                type="date"
                value={trForm.date}
                onChange={(e) => setTrForm({ ...trForm, date: e.target.value })}
                className="input w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Catatan (opsional)</label>
              <input
                value={trForm.note}
                onChange={(e) => setTrForm({ ...trForm, note: e.target.value })}
                className="input w-full"
              />
            </div>
            {trError && <p className="text-sm text-red-600">{trError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTrModal(false)} className="btn-secondary">
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Transfer
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default Accounts