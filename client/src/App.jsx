import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Categories from './pages/Categories'
import Budgets from './pages/Budgets'
import Reports from './pages/Reports'
import { ToastProvider } from './components/ToastProvider'
import Backup from './pages/Backup'
import Accounts from './pages/Accounts'
import Goals from './pages/Goal'
import AuthGate from './components/AuthGate'

function App() {
  return (
  <ToastProvider>
    <AuthGate>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/backup" element={<Backup />} />
          <Route path="/goals" element={<Goals />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </AuthGate>
  </ToastProvider>
  )
}

export default App