import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const menus = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/transactions', label: 'Transaksi', icon: '📋' },
  { to: '/categories', label: 'Kategori', icon: '🏷️' },
  { to: '/budgets', label: 'Anggaran', icon: '🎯' },
  { to: '/reports', label: 'Laporan', icon: '📊' },
]

function MainLayout() {
  const [open, setOpen] = useState(false)

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium ${
      isActive ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      {/* Latar gelap saat menu terbuka (HP) */}
      {open && (
        <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
          
        </div>
      )}

      {/* Sidebar: laci di HP, tetap di layar lebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r bg-white p-4 transition-transform md:static md:w-60 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <h1 className="mb-6 text-2xl font-bold text-blue-600">FinTrack</h1>
        <nav className="space-y-1">
          {menus.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              end={m.to === '/'}
              className={linkClass}
              onClick={() => setOpen(false)}
            >
              <span className="text-base">{m.icon}</span>
              <span>{m.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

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
      <span className="hidden text-sm text-gray-500 md:inline">Personal Finance Manager</span>
      </header>
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout