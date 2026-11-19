import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import { useToast } from '../components/ToastProvider'

function formatSize(b) {
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`
  return `${(b / 1024 / 1024).toFixed(1)} MB`
}

function Backup() {
  const toast = useToast()
  const [files, setFiles] = useState([])
  const [dir, setDir] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      setError('')
      const res = await api.get('/backups')
      setFiles(res.data.files)
      setDir(res.data.dir)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleCreate() {
    setBusy(true)
    try {
      await api.post('/backups')
      toast('Backup berhasil dibuat')
      await load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleRestore(f) {
    const ok = window.confirm(
      `Pulihkan data dari backup ini?\n\n${f.name}\n\nData saat ini akan diganti. Kondisi sekarang otomatis dibackup dulu, jadi bisa dibatalkan.`
    )
    if (!ok) return
    setBusy(true)
    try {
      await api.post('/backups/restore', { name: f.name })
      toast('Restore berhasil. Data sudah dipulihkan.')
      await load()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Cadangan Data</h2>
        <button onClick={handleCreate} disabled={busy} className="btn-primary disabled:opacity-50">
          {busy ? 'Memproses...' : '💾 Backup sekarang'}
        </button>
      </div>

      {dir && (
        <p className="mb-4 text-sm text-gray-500">
          Lokasi: <span className="font-mono">{dir}</span>. Disimpan maksimal 30 backup terakhir.
          Sesekali salin folder ini ke flashdisk atau cloud.
        </p>
      )}

      {loading && <p className="text-gray-500">Memuat...</p>}
      {error && <p className="rounded bg-red-50 p-3 text-red-600">{error}</p>}

      {!loading && !error && files.length === 0 && (
        <p className="card text-center text-gray-400">Belum ada backup.</p>
      )}

      {!loading && !error && files.length > 0 && (
        <div className="card divide-y p-0">
          {files.map((f) => (
            <div key={f.name} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="font-medium">
                  {new Date(f.createdAt).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-gray-400">
                  {f.name} · {formatSize(f.size)}
                </p>
              </div>
              <button
                onClick={() => handleRestore(f)}
                disabled={busy}
                className="btn-secondary disabled:opacity-50"
              >
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Backup