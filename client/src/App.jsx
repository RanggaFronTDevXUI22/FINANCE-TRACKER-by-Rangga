import { useEffect, useState } from 'react'
import axios from 'axios'

function App() {
  const [status, setStatus] = useState('memuat...')

  useEffect(() => {
    axios.get('/api/health')
      .then((res) => setStatus(res.data.status))
      .catch(() => setStatus('gagal terhubung'))
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-blue-600">FinTrack</h1>
      <p className="mt-2">Status backend: {status}</p>
    </div>
  )
}

export default App

