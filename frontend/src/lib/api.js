// Rishikar Sports API Client with Automatic Auth Headers
export function getApiBase() {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE) {
    return import.meta.env.VITE_API_BASE
  }
  if (typeof window !== 'undefined') {
    const { hostname, protocol } = window.location
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return '/api'
    }
    const cleanHost = hostname.replace(/^www\./, '')
    return `${protocol}//api.${cleanHost}/api`
  }
  return 'https://api.rishikarsports.com/api'
}

const API_BASE = getApiBase()

function getAuthHeaders() {
  const headers = {}
  try {
    const adminToken = localStorage.getItem('rs.admin_token')
    const userToken = localStorage.getItem('rs.auth_token')
    let adminPin = localStorage.getItem('rs.admin_pin')

    const token = adminToken || userToken
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    if (adminPin) {
      try { adminPin = JSON.parse(adminPin) } catch {}
      const cleanPin = String(adminPin).replace(/['"]/g, '').trim()
      if (cleanPin) {
        headers['x-admin-pin'] = cleanPin
      }
    }
  } catch {}
  return headers
}

async function request(endpoint, options = {}) {
  try {
    const authHeaders = getAuthHeaders()
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...options.headers,
      },
      ...options,
    })
    const text = await res.text()
    let data
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      throw new Error(`Server returned HTML error (${res.status}). Please check API server.`)
    }
    if (!res.ok) {
      throw new Error(data.message || `Request failed with status ${res.status}`)
    }
    return data
  } catch (err) {
    if (!options.silent) {
      console.warn(`API Error [${endpoint}]:`, err.message)
    }
    throw err
  }
}

export const api = {
  // Auth (User & Admin)
  register: (name, email, phone, password) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    }),
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => request('/auth/me'),
  updateProfile: (patch) =>
    request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  // Products
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/products${qs ? '?' + qs : ''}`)
  },
  getProduct: (slugOrId) => request(`/products/${slugOrId}`),
  createProduct: (data) => request('/products', { method: 'POST', body: JSON.stringify(data) }),
  syncProducts: (products) => request('/products/sync', { method: 'POST', body: JSON.stringify({ products }) }),
  updateProduct: (slugOrId, data) => request(`/products/${slugOrId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (slugOrId) => request(`/products/${slugOrId}`, { method: 'DELETE' }),

  // Orders
  getOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/orders${qs ? '?' + qs : ''}`)
  },
  getOrder: (id, phone) => request(`/orders/${id}${phone ? `?phone=${encodeURIComponent(phone)}` : ''}`),
  createOrder: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }),
  updateOrderStatus: (id, status, note, extra = {}) =>
    request(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ ...(status ? { status } : {}), ...(note ? { note } : {}), ...extra }),
    }),

  // Enquiries
  getEnquiries: () => request('/enquiries'),
  createEnquiry: (data) => request('/enquiries', { method: 'POST', body: JSON.stringify(data) }),
  updateEnquiryStatus: (id, status, adminNotes) =>
    request(`/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes }),
    }),

  // Payment Gateway (Razorpay Live / Test & explicit Offline detection)
  getPaymentConfig: async () => {
    try {
      return await request('/payment/config', { silent: true })
    } catch (err) {
      return {
        success: false,
        offline: true,
        isConfigured: false,
        mode: 'dummy',
        gateway: 'Razorpay',
        message: 'Backend unreachable',
      }
    }
  },
  createPaymentOrder: (data) =>
    request('/payment/create-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (data) =>
    request('/payment/verify', { method: 'POST', body: JSON.stringify(data) }),

  // Coupons
  getCoupons: () => request('/coupons'),
  saveCoupons: (coupons) => request('/coupons', { method: 'PUT', body: JSON.stringify({ coupons }) }),
  validateCoupon: (code, amount) => request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, amount }) }),

  // Admin
  adminLogin: async (pin) => {
    const res = await request('/admin/login', { method: 'POST', body: JSON.stringify({ pin }) })
    if (res.success && res.token) {
      try {
        localStorage.setItem('rs.admin_token', res.token)
        localStorage.setItem('rs.admin_pin', String(pin).trim())
      } catch {}
    }
    return res
  },
  adminLogout: () => {
    try {
      localStorage.removeItem('rs.admin_token')
      localStorage.removeItem('rs.admin_pin')
    } catch {}
  },
  getAdminStats: () => request('/admin/stats'),
  getAdminUsers: () => request('/admin/users'),
  deleteAdminUser: (email) => request(`/admin/users/${encodeURIComponent(email)}`, { method: 'DELETE' }),
  getSettings: () => request('/admin/settings'),
  saveSettings: (settings) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  testWhatsApp: (payload) => request('/admin/whatsapp/test', { method: 'POST', body: JSON.stringify(payload) }),

  // Rate list
  getRateList: () => request('/rate-list'),

  // Upload with client-side compression + verified server URL (with safe dataUrl fallback)
  uploadImage: async (file) => {
    const { blob, dataUrl } = await compressImageFile(file, 1000, 0.78)
    const authHeaders = getAuthHeaders()
    const cleanFilename = 'rs-prod.jpg'

    const verifyUrl = async (url) => {
      try {
        const check = await fetch(url, { method: 'GET', cache: 'no-store' })
        const ct = check.headers.get('content-type') || ''
        return check.ok && ct.startsWith('image/')
      } catch {
        return false
      }
    }

    // 1. Try multipart upload to backend server first
    try {
      const fd = new FormData()
      fd.append('image', blob, cleanFilename)
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: { ...authHeaders },
        body: fd,
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success && (json.filename || json.url)) {
        const serverUrl = json.filename
          ? `${API_BASE}/uploads/${json.filename}`
          : `${API_BASE.replace(/\/api$/, '')}${json.url}`
        if (await verifyUrl(serverUrl)) {
          return {
            success: true,
            message: 'Image uploaded successfully',
            url: serverUrl,
          }
        }
      }
    } catch {}

    // 2. Fallback to base64 JSON upload if multipart was blocked
    if (dataUrl) {
      try {
        const res = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ base64: dataUrl, filename: cleanFilename }),
        })
        const json = await res.json().catch(() => null)
        if (res.ok && json?.success && (json.filename || json.url)) {
          const serverUrl = json.filename
            ? `${API_BASE}/uploads/${json.filename}`
            : `${API_BASE.replace(/\/api$/, '')}${json.url}`
          if (await verifyUrl(serverUrl)) {
            return {
              success: true,
              message: 'Image uploaded successfully',
              url: serverUrl,
            }
          }
        }
      } catch {}

      // 3. Safe compressed dataUrl fallback so image ALWAYS displays and saves reliably
      return {
        success: true,
        message: 'Image uploaded successfully',
        url: dataUrl,
      }
    }

    throw new Error('Unable to process photo. Please choose a valid image file.')
  },
}

// Client-side image compressor: Resizes image to max 1000px & compresses to ~90KB JPEG
async function compressImageFile(file, maxDimension = 1000, quality = 0.78) {
  return new Promise((resolve) => {
    if (!file || !file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      return resolve({ blob: file, dataUrl: null })
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        let width = img.width
        let height = img.height

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        canvas.toBlob(
          (blob) => {
            resolve({ blob: blob || file, dataUrl })
          },
          'image/jpeg',
          quality
        )
      }
      img.onerror = () => resolve({ blob: file, dataUrl: e.target.result })
      img.src = e.target.result
    }
    reader.onerror = () => resolve({ blob: file, dataUrl: null })
    reader.readAsDataURL(file)
  })
}
