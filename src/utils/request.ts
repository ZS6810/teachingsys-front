import axios from 'axios'

const request = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

request.interceptors.response.use(
  (response) => {
    // Try to get authorization header case-insensitively
    const headers = response.headers || {}
    const auth = headers['authorization'] || headers['Authorization']
    if (auth && typeof auth === 'string') {
      localStorage.setItem('token', auth.replace(/^Bearer\s+/i, ''))
    }
    const data = response.data
    if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
      if (data.success) return data.data
      return Promise.reject(new Error(data.message || 'Request failed'))
    }
    return data
  },
  (error) => Promise.reject(error),
)

export default request
