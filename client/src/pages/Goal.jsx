import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import EmojiPicker from '../components/EmojiPicker'
import { useToast } from '../components/ToastProvider'
import { formatRupiah, formatDate, toInputDate } from '../utils/format'

const today = () => new Date().toISOString().slice(0, 10)
const emptyGoal = { name: '', icon: '', target: '', deadline: '' }
const emptyDeposit = () => ({ amount: '', date: today(), note: '' })

function monthsLeft(deadline) {
  const ms = new Date(deadline).getTime() - Date.now()
  if (ms <= 0) return 0
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24 * 30)))
}

function Goals() {
  const toast = useToast()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  const [goalModal, setGoalModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [goalForm, setGoalForm] = useState(emptyGoal)
  const [goalError, setGoalError] = useState('')

  const [depositGoal, setDepositGoal] = useState(null)
  const [depForm, setDepForm] = useState(emptyDeposit())
  const [depError, setDepError] = useState('')

  async function load() {
    try {
      setError('')
      const res = await api.get('/goals')
      setGoals(res.data)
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
    setGoalForm(emptyGoal)
    setGoalError('')
    setGoalModal(true)
  }

  function openEdit(g) {
    setEditingId(g.id)
    setGoalForm({
      name: g.name,
      icon: g.icon || '',
      target: String(g.target),
      deadline: g.deadline ? toInputDate(g.deadline) : '',
    })
    setGoalError('')
    setGoalModal(true)
  }

  async function submitGoal(e) {
    e.preventDefault()
    const payload = {
      name: goalForm.name,
      icon: goalForm.icon,
      target: Number(goalForm.target),
      deadline: goalForm.deadline || null,
    }
    try {
      if (editingId) {
        await api.put(`/goals/${editingId}`, payload)
      } else {
        await api.post('/goals', payload)
      }
      setGoalModal(false)
      toast(editingId ? 'Berhasil diperbarui' : 'Berhasil ditambahkan')
      load()
    } catch (err) {
      setGoalError(getErrorMessage(err))
    }
  }

  async function deleteGoal(g) {
    if (!window.confirm(`Hapus target "${g.name}" beserta semua setorannya?`)) return
    try {
      await api.delete(`/goals/${g.id}`)
      toast('Berhasil dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  function openDeposit(g) {
    setDepositGoal(g)
    setDepForm(emptyDeposit())
    setDepError('')
  }

  async function submitDeposit(e) {
    e.preventDefault()
    try {
      await api.post(`/goals/${depositGoal.id}/deposits`, {
        amount: Number(depForm.amount),
        date: depForm.date,
        note: depForm.note,
      })
      setDepositGoal(null)
      toast('Setoran dicatat')
      load()
    } catch (err) {
      setDepError(getErrorMessage(err))
    }
  }

  async function deleteDeposit(d) {
    if (!window.confirm('Hapus setoran ini?')) return
    try {
      await api.delete(`/goals/deposits/${d.id}`)
      toast('Setoran dihapus')
      load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Target Keuangan</h2>
        <button onClick={openAdd} className="btn-primary">
          + Tambah
        </button>
      </div>

      <p className="text-sm text-gray-500">
        Setoran hanya mencatat progres target, tidak mengurangi saldo akun.
      </p>

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && goals.length === 0 && (
        <p className="card text-center text-gray-400">Belum ada target.</p>
      )}

      {!loading && !error && goals.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.saved / g.target) * 100))
            const m = g.deadline && !g.done ? monthsLeft(g.deadline) : null
            return (
              <div key={g.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {g.icon} {g.name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {g.deadline ? `Tenggat ${formatDate(g.deadline)}` : 'Tanpa tenggat'}
                    </p>
                  </div>
                  <span className="space-x-3 text-sm">
                    <button onClick={() => openEdit(g)} className="text-blue-600 hover:underline">
                      Edit
                    </button>
                    <button onClick={() => deleteGoal(g)} className="text-red-600 hover:underline">
                      Hapus
                    </button>
                  </span>
                </div>

                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full ${g.done ? 'bg-green-600' : 'bg-blue-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-sm text-gray-600">
                  <span>
                    {formatRupiah(g.saved)} / {formatRupiah(g.target)} ({pct}%)
                  </span>
                  <span>{g.done ? '🎉 Tercapai' : `Kurang ${formatRupiah(g.remaining)}`}</span>
                </div>

                {m !== null && (
                  <p className="mt-2 text-xs text-gray-500">
                    {m === 0
                      ? 'Sudah lewat tenggat.'
                      : `Perlu menyisihkan ${formatRupiah(Math.ceil(g.remaining / m))} per bulan (${m} bulan lagi).`}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between">
                  <button onClick={() => openDeposit(g)} className="btn-primary">
                    + Setor
                  </button>
                  <button
                    onClick={() => setOpenId(openId === g.id ? null : g.id)}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {openId === g.id ? 'Sembunyikan' : `Riwayat (${g.deposits.length})`}
                  </button>
                </div>

                {openId === g.id && (
                  <ul className="mt-3 divide-y border-t">
                    {g.deposits.length === 0 && (
                      <li className="py-2 text-sm text-gray-400">Belum ada setoran.</li>
                    )}
                    {g.deposits.map((d) => (
                      <li key={d.id} className="flex items-center justify-between py-2 text-sm">
                        <div>
                          <p className="font-medium">{formatRupiah(d.amount)}</p>
                          <p className="text-xs text-gray-400">
                            {formatDate(d.date)}
                            {d.note ? ` · ${d.note}` : ''}
                          </p>
                        </div>
                        <button
                          onClick={() => deleteDeposit(d)}
                          className="text-red-600 hover:underline"
                        >
                          Hapus
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}

      {goalModal && (
        <Modal title={editingId ? 'Edit Target' : 'Tambah Target'} onClose={() => setGoalModal(false)}>
          <form onSubmit={submitGoal} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Nama</label>
              <input
                value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                className="input w-full"
                placeholder="mis. Laptop Baru"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Target (Rp)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={goalForm.target}
                onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })}
                className="input w-full"
                placeholder="10000000"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Tenggat (opsional)</label>
              <input
                type="date"
                value={goalForm.deadline}
                onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                className="input w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ikon (opsional)</label>
              <EmojiPicker
                value={goalForm.icon}
                onChange={(icon) => setGoalForm({ ...goalForm, icon })}
              />
            </div>
            {goalError && <p className="text-sm text-red-600">{goalError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setGoalModal(false)} className="btn-secondary">
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}

      {depositGoal && (
        <Modal title={`Setor ke ${depositGoal.name}`} onClose={() => setDepositGoal(null)}>
          <form onSubmit={submitDeposit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Nominal (Rp)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={depForm.amount}
                onChange={(e) => setDepForm({ ...depForm, amount: e.target.value })}
                className="input w-full"
                placeholder="500000"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Tanggal</label>
              <input
                type="date"
                value={depForm.date}
                onChange={(e) => setDepForm({ ...depForm, date: e.target.value })}
                className="input w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Catatan (opsional)</label>
              <input
                value={depForm.note}
                onChange={(e) => setDepForm({ ...depForm, note: e.target.value })}
                className="input w-full"
              />
            </div>
            {depError && <p className="text-sm text-red-600">{depError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDepositGoal(null)} className="btn-secondary">
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default Goals