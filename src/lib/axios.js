import axios from 'axios'

const api = axios.create({
    baseURL: 'http://127.0.0.1:8000/api/',
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    }
})

api.interceptors.request.use(config => {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    // 1. Force fresh data: Add cache-busting timestamp to all GET requests
    if (config.method === 'get') {
        config.params = {
            ...config.params,
            _t: Date.now()
        }
    }

    // 2. Add standard no-cache headers to every request
    config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    config.headers['Pragma'] = 'no-cache'
    config.headers['Expires'] = '0'

    return config
})

export default api
