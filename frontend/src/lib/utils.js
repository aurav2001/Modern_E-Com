export const formatPrice = (n) =>
  '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN')

export const escHtml = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))

export const discountPct = (p) =>
  p?.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0

export const cx = (...a) => a.filter(Boolean).join(' ')

export const titleCase = (s = '') =>
  s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase()

export function loadLS(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
export function saveLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

// Delivery estimate: N days from now
export function deliveryDate(days = 5) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

const PAYMENT_LABELS = {
  razorpay: 'Razorpay (Online)',
  online: 'Online Payment',
  upi: 'UPI',
  card: 'Card',
  cod: 'Cash on Delivery',
}

export function formatPaymentLabel(order) {
  if (!order) return 'Online'
  if (order.paymentMethod) return order.paymentMethod
  const key = String(order.payment || '').trim().toLowerCase()
  return PAYMENT_LABELS[key] || order.payment || 'Online'
}

// Normalize backend/frontend order shapes into one safe unified structure
export function normalizeOrder(o) {
  if (!o || typeof o !== 'object') return o
  const srcAddr = o.address && typeof o.address === 'object' ? o.address : (o.customer || {})
  const line1 = srcAddr.line1 || (typeof srcAddr.address === 'string' ? srcAddr.address : '') || ''
  const line2 = srcAddr.line2 || ''
  const address = {
    name: srcAddr.name || o.customer?.name || 'Customer',
    phone: srcAddr.phone || o.customer?.phone || '',
    email: srcAddr.email || o.email || o.customer?.email || '',
    line1,
    line2,
    address: srcAddr.address || [line1, line2].filter(Boolean).join(', '),
    city: srcAddr.city || o.customer?.city || '',
    state: srcAddr.state || o.customer?.state || '',
    pincode: srcAddr.pincode || srcAddr.pin || o.customer?.pincode || '',
    type: srcAddr.type || 'Home',
  }

  const placedAt =
    typeof o.placedAt === 'number' && Number.isFinite(o.placedAt)
      ? o.placedAt
      : o.createdAt
        ? new Date(o.createdAt).getTime() || Date.now()
        : Date.now()

  const items = Array.isArray(o.items)
    ? o.items.map((it, idx) => ({
        ...it,
        key: it.key || `${it.slug || it.id || 'item'}_${idx}`,
      }))
    : []

  const shipping = o.shipping !== undefined ? Number(o.shipping) : Number(o.shippingFee || 0)

  return {
    ...o,
    placedAt,
    email: o.email || address.email || '',
    address,
    customer: o.customer || address,
    items,
    shipping,
    shippingFee: o.shippingFee !== undefined ? Number(o.shippingFee) : shipping,
    payment: o.payment || (String(o.paymentMethod || '').toLowerCase().includes('cod') ? 'cod' : 'razorpay'),
  }
}
