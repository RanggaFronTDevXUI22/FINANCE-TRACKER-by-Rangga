import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export function getErrorMessage(err) {
  return err.response?.data?.error || 'Tidak bisa terhubung ke server'
}

export default api