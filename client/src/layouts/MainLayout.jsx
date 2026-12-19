import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import api from '../api/client'

const menus = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/transactions', label: 'Transaksi', icon: '📋' },
  { to: '/categories', label: 'Kategori', icon: '🏷️' },
  { to: '/budgets', label: 'Anggaran', icon: '🎯' },
  { to: '/reports', label: 'Laporan', icon: '📊' },
  { to: '/backup', label: 'Cadangan', icon: '💾' },
  { to: '/accounts', label: 'Akun', icon: '🏦' },
  { to: '/goals', label: 'Target', icon: '🐷' },
]

const MORE = ['/reports', '/goals', '/accounts', '/backup']

function MainLayout() {
  const [open, setOpen] = useState(false)

  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem('theme')
      if (saved) return saved === 'dark'
    } catch {
      // abaikan
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {
      // abaikan
    }
  }, [dark])

  function toggleTheme() {
    const next = !dark
    const apply = () => {
      document.documentElement.classList.toggle('dark', next)
      setDark(next)
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduce) {
      apply()
      return
    }

    const transition = document.startViewTransition(apply)
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0 0)'] },
        {
          duration: 700,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        }
      )
    })
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      // abaikan
    }
    window.dispatchEvent(new Event('auth-expired'))
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium ${
      isActive ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      {/* Latar gelap saat menu terbuka (HP) */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

            {/* Bottom navigation (HP), gaya Instagram */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {[
            { to: '/', label: 'Beranda', icon: '🏠', match: (p) => p === '/' },
            { to: '/transactions', label: 'Transaksi', icon: '📋', match: (p) => p.startsWith('/transactions') },
            { to: '/budgets', label: 'Anggaran', icon: '🎯', match: (p) => p.startsWith('/budgets') },
            { to: '/categories', label: 'Kategori', icon: '🏷️', match: (p) => p.startsWith('/categories') },
            { to: '/more', label: 'Lainnya', icon: '☰', match: (p) => MORE.some((x) => p.startsWith(x)) },
          ].map((m) => {
            const active = m.match(pathname)
            return (
              <Link key={m.to} to={m.to} className="relative flex flex-col items-center justify-center gap-0.5 py-2">
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-violet-600" />}
                <span className={`text-2xl leading-none transition-transform ${active ? 'scale-110' : 'opacity-60 grayscale'}`}>
                  {m.icon}
                </span>
                <span className={`text-[10px] ${active ? 'font-semibold' : 'text-gray-500'}`}>{m.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-white px-4 py-3 md:px-6">
          <button
            className="rounded border px-3 py-1 text-lg leading-none md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            ☰
          </button>
          <span className="font-semibold text-blue-600 md:hidden">FinTrack</span>
          <span className="hidden text-sm text-gray-500 md:inline">
            Personal Finance Manager
          </span>
          <button
            onClick={toggleTheme}
            className="ml-auto rounded border px-3 py-1 text-sm"
            aria-label="Ganti tema"
          >
            {dark ? '☀️' : '🌙'}
          </button>
          <button onClick={logout} className="rounded border px-3 py-1 text-sm">
            Keluar
          </button>
        </header>
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout