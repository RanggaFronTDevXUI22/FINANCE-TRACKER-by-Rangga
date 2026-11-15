import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const menus = [
  { to: '/', label: 'Dashboard' },
  { to: '/transactions', label: 'Transaksi' },
  { to: '/categories', label: 'Kategori' },
  { to: '/budgets', label: 'Anggaran' },
  { to: '/reports', label: 'Laporan' },
]

function MainLayout() {
  const [open, setOpen] = useState(false)

  const linkClass = ({ isActive }) =>
    `block rounded-lg px-4 py-2 text-sm font-medium ${
      isActive ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      {/* Sidebar */}
      <aside
        className={`${open ? 'block' : 'hidden'} w-full border-r bg-white p-4 md:block md:w-60`}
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
              {m.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Konten */}
      <div className="flex-1">
        <header className="flex items-center justify-between border-b bg-white px-6 py-3">
          <button
            className="rounded border px-3 py-1 text-sm md:hidden"
            onClick={() => setOpen(!open)}
          >
            Menu
          </button>
          <span className="text-sm text-gray-500">Personal Finance Manager</span>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout