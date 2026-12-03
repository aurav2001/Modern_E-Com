// Tiny localStorage-backed "database" shared by the storefront and the admin panel.
// Base data ships in src/data; anything the admin edits is stored as an override.
import baseProducts from '../data/products.json'
import baseMenu from '../data/menu.json'
import { BRAND, COUPONS as BASE_COUPONS, CATEGORY_TILES, MANUFACTURE, FREE_SHIP_ABOVE, SHIPPING_FEE, COD_FEE } from '../data/content'
import { loadLS, saveLS, normalizeOrder } from './utils'
import { api } from './api'

export const KEYS = {
  products: 'rs.products.v2',
  orders: 'rs.orders',
  users: 'rs.users',
  enquiries: 'rs.enquiries',
  settings: 'rs.settings',
  coupons: 'rs.coupons',
  admin: 'rs.admin',
  categories: 'rs.categories',
}

export const DEFAULT_FABRIC_OPTIONS = [
  { id: 'dotknit', name: 'Dotknit Breathable', baseRate: 420, gsm: '160 GSM', tag: 'Most Popular for Matches' },
  { id: 'superpoly', name: 'Superpoly Durable', baseRate: 350, gsm: '180 GSM', tag: 'Value & Tough Durability' },
  { id: 'pmc', name: 'PMC Poly Mesh', baseRate: 400, gsm: '150 GSM', tag: 'Ultra-Light Training' },
  { id: 'lycra', name: '4-Way Lycra Stretch', baseRate: 450, gsm: '190 GSM', tag: 'Athletic Muscle Fit' },
  { id: 'jacquard', name: 'Jacquard Pro Weave', baseRate: 550, gsm: '210 GSM', tag: 'Elite Sublimation Finish' },
]

export const DEFAULT_KIT_PACKAGES = [
  {
    id: 'jersey',
    name: 'Match Jersey Only',
    badge: 'Standard Top',
    extraPrice: 0,
    desc: 'Sublimated Pro Match Jersey with Name & Number',
  },
  {
    id: 'kit',
    name: 'Jersey + Lower Set',
    badge: 'Best Seller for Clubs',
    extraPrice: 320,
    desc: 'Matching Dry-Fit Athletic Track Pant / Lower with Team Piping',
  },
  {
    id: 'pro',
    name: 'Full Pro Kit (+ Cap)',
    badge: 'Complete Match Pro Kit',
    extraPrice: 440,
    desc: 'Jersey + Lower + Custom Sublimated Athletic Team Cap',
  },
]

export const DEFAULT_SETTINGS = {
  phone: BRAND.phone,
  phoneIntl: BRAND.phoneIntl,
  email: BRAND.email,
  address: BRAND.address,
  addressShort: BRAND.addressShort,
  hours: BRAND.hours,
  moq: BRAND.moq,
  freeShipAbove: FREE_SHIP_ABOVE,
  shippingFee: SHIPPING_FEE,
  codFee: COD_FEE,
  adminPin: '1234',
  customizerFabrics: DEFAULT_FABRIC_OPTIONS,
  customizerPackages: DEFAULT_KIT_PACKAGES,
}

const listeners = new Set()
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const notify = () => listeners.forEach((fn) => fn())

// ── Categories & Sub-categories ───────────────────────────
export const BASE_CATS = [
  { slug: 'jerseys', name: 'Jerseys' },
  { slug: 'tshirts', name: 'T-Shirts & Polos' },
  { slug: 'teamwear', name: 'Teamwear' },
  { slug: 'accessories', name: 'Accessories' },
]

export const BASE_SUBS = {
  jerseys: ['sublimation-jerseys', 'football-jerseys', 'cricket-jerseys'],
  tshirts: ['polo-tshirts', 'round-neck-tees', 'sleeveless-tees'],
  teamwear: ['tracksuits', 'track-jackets', 'hoodies', 'lowers', 'shorts'],
  accessories: ['kit-bags', 'caps', 'bottles'],
}

export function getCategories() {
  const custom = loadLS(KEYS.categories, null)
  if (!custom) return { cats: BASE_CATS, subs: BASE_SUBS }
  return {
    cats: custom.cats || BASE_CATS,
    subs: custom.subs || BASE_SUBS,
  }
}

export function addCategory(name) {
  const cur = getCategories()
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  if (!slug || cur.cats.some((c) => c.slug === slug)) return cur
  const next = {
    cats: [...cur.cats, { slug, name: name.trim() }],
    subs: { ...cur.subs, [slug]: [] },
  }
  saveLS(KEYS.categories, next)
  notify()
  return next
}

export function addSubCategory(catSlug, subName) {
  const cur = getCategories()
  const subSlug = subName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  if (!subSlug) return cur
  const existing = cur.subs[catSlug] || []
  if (existing.includes(subSlug)) return cur
  const next = {
    ...cur,
    subs: {
      ...cur.subs,
      [catSlug]: [...existing, subSlug],
    },
  }
  saveLS(KEYS.categories, next)
  notify()
  return next
}

export function deleteCategory(slug) {
  const cur = getCategories()
  const nextCats = cur.cats.filter((c) => c.slug !== slug)
  const nextSubs = { ...cur.subs }
  delete nextSubs[slug]
  const next = {
    cats: nextCats.length > 0 ? nextCats : BASE_CATS,
    subs: nextSubs,
  }
  saveLS(KEYS.categories, next)
  notify()
  return next
}

export function deleteSubCategory(catSlug, subSlug) {
  const cur = getCategories()
  const existing = cur.subs[catSlug] || []
  const next = {
    ...cur,
    subs: {
      ...cur.subs,
      [catSlug]: existing.filter((s) => s !== subSlug),
    },
  }
  saveLS(KEYS.categories, next)
  notify()
  return next
}

// ── Products ──────────────────────────────────────────────
export function cleanProductImg(rawImg, fallback = '/products/jersey.png') {
  if (!rawImg || typeof rawImg !== 'string') return fallback
  let img = rawImg.trim()
  if (img.startsWith('http://rishikarsports.com/')) {
    img = img.replace('http://rishikarsports.com', '')
  }
  // Restore bare base64 payloads that lost their data: prefix (avoids 414 Request-URI Too Long)
  if (img.startsWith('/9j/') && img.length > 40) {
    return `data:image/jpeg;base64,${img}`
  }
  if (img.startsWith('iVBORw0KGgo') && img.length > 40) {
    return `data:image/png;base64,${img}`
  }
  // Detect broken base64 header without payload
  if (img === 'data:image/jpeg;base64' || img === 'data:image/png;base64' || img === 'data:image/jpeg;base64,' || img === 'data:image/png;base64,') {
    return fallback
  }
  // If data URL, ensure valid payload exists and NEVER split on comma
  if (img.startsWith('data:')) {
    const comma = img.indexOf(',')
    if (comma !== -1 && img.length > comma + 10) {
      return img
    }
    return fallback
  }
  // If multiple comma-separated URLs, take the first
  if (img.includes(',')) {
    img = img.split(',')[0].trim()
  }
  return img || fallback
}

export function cleanCurrencyText(val) {
  if (typeof val !== 'string') return val
  return val.replace(/[뿯뼽]+₽?|₽|â‚¹/g, '₹')
}

export const getProducts = () => {
  const cached = loadLS(KEYS.products, null)
  const list = (cached && Array.isArray(cached) && cached.length > 0) ? cached : baseProducts
  return list.map((p) => {
    const baseP = baseProducts.find((b) => b.slug === p.slug || b.id === p.id)
    const baseImg = baseP?.image && (!baseP.image.startsWith('data:image/jpeg;base64') || baseP.image.length > 30) ? baseP.image : '/products/jersey.png'

    const img = cleanProductImg(p.image, baseImg)
    const rawGallery = Array.isArray(p.gallery) && p.gallery.length ? p.gallery : (baseP?.gallery || [])
    const gallery = rawGallery.map((g, idx) => {
      const baseG = baseP?.gallery?.[idx] || baseImg
      return cleanProductImg(g, baseG)
    })
    const colors = Array.isArray(p.colors)
      ? p.colors.map((c) => ({
          ...c,
          ...(c.image ? { image: cleanProductImg(c.image, img) } : {}),
          ...(Array.isArray(c.images) ? { images: c.images.map((ci) => cleanProductImg(ci, img)) } : {}),
        }))
      : p.colors
    return {
      ...p,
      name: cleanCurrencyText(p.name),
      description: cleanCurrencyText(p.description),
      fabric: cleanCurrencyText(p.fabric),
      features: Array.isArray(p.features) ? p.features.map(cleanCurrencyText) : p.features,
      fabricOptions: Array.isArray(p.fabricOptions)
        ? p.fabricOptions.map((fo) => ({ ...fo, name: cleanCurrencyText(fo.name) }))
        : p.fabricOptions,
      image: img,
      gallery: gallery.length ? gallery : [img],
      ...(colors ? { colors } : {}),
    }
  })
}
export function saveProducts(list) {
  saveLS(KEYS.products, list)
  notify()
  return list
}
export function upsertProduct(product) {
  const list = getProducts()
  const i = list.findIndex((p) => p.slug === product.slug)
  let next
  if (i === -1) {
    next = [{ ...product, id: Math.max(0, ...list.map((p) => p.id)) + 1 }, ...list]
    api.createProduct(product).catch(() => {})
  } else {
    next = [...list]
    next[i] = { ...next[i], ...product }
    api.updateProduct(product.slug, product).catch(() => api.createProduct(product).catch(() => {}))
  }
  return saveProducts(next)
}
export const deleteProduct = (slug) => {
  api.deleteProduct(slug).catch(() => {})
  return saveProducts(getProducts().filter((p) => p.slug !== slug))
}
export const resetProducts = () => { localStorage.removeItem(KEYS.products); notify(); return baseProducts }

// ── Menu (read-only, but counts follow the live catalogue) ─
export function getMenu() {
  const products = getProducts()
  const count = (sub, catSlug) => products.filter((p) => {
    const hasSub = p.subs && p.subs.includes(sub)
    if (!catSlug) return hasSub
    return hasSub && (p.categories ? p.categories.includes(catSlug) : true)
  }).length
  const { cats, subs } = getCategories()
  const baseSlugs = new Set(baseMenu.map((m) => m.slug))
  const extraCats = cats.filter((c) => !baseSlugs.has(c.slug)).map((c) => ({
    name: c.name,
    slug: c.slug,
    groups: [
      {
        name: `Shop ${c.name}`,
        items: (subs[c.slug] || []).map((s) => ({
          name: s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
          slug: s,
          count: count(s, c.slug),
        })),
      },
    ],
  }))
  const fullMenu = [...baseMenu, ...extraCats]
  return fullMenu.map((cat) => ({
    ...cat,
    groups: cat.groups.map((g) => ({ ...g, items: g.items.map((it) => ({ ...it, count: count(it.slug, cat.slug) })) })),
  }))
}

// ── Orders ────────────────────────────────────────────────
export const getOrders = () => {
  const list = loadLS(KEYS.orders, [])
  return Array.isArray(list) ? list.map(normalizeOrder) : []
}
export function saveOrders(list) {
  const normalized = (Array.isArray(list) ? list : []).map(normalizeOrder)
  saveLS(KEYS.orders, normalized)
  notify()
  return normalized
}
export function setOrderStatus(id, status) {
  const orders = getOrders().map((o) => (o.id === id ? { ...o, status, statusAt: Date.now() } : o))
  saveLS(KEYS.orders, orders)
  api.updateOrderStatus(id, status).catch(() => {})
  notify()
  return orders
}
export function updateOrderTracking(id, updates) {
  const orders = getOrders().map((o) => (o.id === id ? { ...o, ...updates } : o))
  saveLS(KEYS.orders, orders)
  api.updateOrderStatus(id, undefined, 'Courier tracking details updated', updates).catch(() => {})
  notify()
  return orders
}
export function deleteOrder(id) {
  const orders = getOrders().filter((o) => o.id !== id)
  saveLS(KEYS.orders, orders)
  notify()
  return orders
}

// ── Customers ─────────────────────────────────────────────
export const getUsers = () => {
  const raw = loadLS(KEYS.users, [])
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const unique = raw.filter((u) => {
    if (!u || !u.email) return false
    const em = String(u.email).toLowerCase().trim()
    if (seen.has(em)) return false
    seen.add(em)
    return true
  })
  if (unique.length !== raw.length) {
    saveLS(KEYS.users, unique)
  }
  return unique
}
export function deleteUser(email) {
  const cleanEmail = String(email).toLowerCase().trim()
  const list = getUsers().filter((u) => String(u.email || '').toLowerCase().trim() !== cleanEmail)
  saveLS(KEYS.users, list)
  api.deleteAdminUser(email).catch(() => {})
  notify()
  return list
}
export function cleanDuplicateUsers() {
  const list = getUsers()
  saveLS(KEYS.users, list)
  notify()
  return list
}
export async function syncUsersFromServer() {
  try {
    const res = await api.getAdminUsers()
    if (res?.success && Array.isArray(res.data)) {
      const local = getUsers()
      const map = new Map()
      local.forEach((u) => {
        if (u && u.email) map.set(String(u.email).toLowerCase().trim(), u)
      })
      res.data.forEach((srv) => {
        if (srv && srv.email) {
          const em = String(srv.email).toLowerCase().trim()
          const prev = map.get(em) || {}
          map.set(em, { ...prev, ...srv })
        }
      })
      const merged = Array.from(map.values())
      saveLS(KEYS.users, merged)
      notify()
      return merged
    }
  } catch (err) {
    console.warn('[Sync Users Notice]', err.message)
  }
  return getUsers()
}

// ── Enquiries (bulk quote + contact form) ─────────────────
function normalizeEnquiry(e) {
  if (!e || typeof e !== 'object') return e
  const at =
    typeof e.at === 'number' && Number.isFinite(e.at)
      ? e.at
      : e.createdAt
        ? new Date(e.createdAt).getTime() || Date.now()
        : Date.now()
  return {
    ...e,
    at,
    type: e.type || e.sport || 'Bulk Enquiry',
    org: e.org || (e.teamName && e.teamName !== 'Not specified' ? e.teamName : ''),
    qty: e.qty ?? e.quantity,
    message: e.message || e.notes || '',
  }
}
export const getEnquiries = () => {
  const list = loadLS(KEYS.enquiries, [])
  return Array.isArray(list) ? list.map(normalizeEnquiry) : []
}
export function saveEnquiries(list) {
  const normalized = (Array.isArray(list) ? list : []).map(normalizeEnquiry)
  saveLS(KEYS.enquiries, normalized)
  notify()
  return normalized
}
export async function syncEnquiriesFromServer() {
  try {
    const res = await api.getEnquiries()
    if (res?.success && Array.isArray(res.data)) {
      const local = getEnquiries()
      const map = new Map()
      local.forEach((e) => { if (e?.id) map.set(e.id, normalizeEnquiry(e)) })
      res.data.forEach((srv) => {
        if (srv?.id) {
          const prev = map.get(srv.id) || {}
          map.set(srv.id, normalizeEnquiry({ ...prev, ...srv }))
        }
      })
      const sorted = Array.from(map.values()).sort((a, b) => (b.at || 0) - (a.at || 0))
      return saveEnquiries(sorted)
    }
  } catch (err) {
    console.warn('[Sync Enquiries Notice]', err.message)
  }
  return getEnquiries()
}
export function addEnquiry(e) {
  const list = [{ id: 'ENQ' + Date.now().toString().slice(-8), at: Date.now(), status: 'New', ...e }, ...getEnquiries()]
  saveLS(KEYS.enquiries, list)
  api.createEnquiry(e).catch(() => {})
  notify()
  return list
}
export function setEnquiryStatus(id, status) {
  const list = getEnquiries().map((e) => (e.id === id ? { ...e, status } : e))
  saveLS(KEYS.enquiries, list)
  api.updateEnquiryStatus(id, status).catch(() => {})
  notify()
  return list
}
export function deleteEnquiry(id) {
  const list = getEnquiries().filter((e) => e.id !== id)
  saveLS(KEYS.enquiries, list)
  notify()
  return list
}

// ── Settings ──────────────────────────────────────────────
export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...loadLS(KEYS.settings, {}) })
export const getHomeShowcase = () => {
  const s = getSettings()
  return {
    categoryTiles: Array.isArray(s.homeCategoryTiles) && s.homeCategoryTiles.length ? s.homeCategoryTiles : CATEGORY_TILES,
    manufacture: Array.isArray(s.homeManufacture) && s.homeManufacture.length ? s.homeManufacture : MANUFACTURE,
  }
}
export const getCustomizerFabrics = () => getSettings().customizerFabrics || DEFAULT_FABRIC_OPTIONS
export const getCustomizerPackages = () => getSettings().customizerPackages || DEFAULT_KIT_PACKAGES
export function saveSettings(patch, { sync = true } = {}) {
  const next = { ...getSettings(), ...patch }
  saveLS(KEYS.settings, next)
  if (sync) {
    api.saveSettings(next).catch(() => {})
  }
  notify()
  return next
}

// ── Coupons ───────────────────────────────────────────────
export const getCoupons = () => loadLS(KEYS.coupons, null) || BASE_COUPONS
export function saveCoupons(mapOrArr, { sync = true } = {}) {
  const map = Array.isArray(mapOrArr)
    ? Object.fromEntries(
        mapOrArr
          .filter((c) => c && c.code)
          .map((c) => [
            String(c.code).trim().toUpperCase(),
            {
              type: c.type === 'percent' || c.type === 'pct' ? 'pct' : 'flat',
              value: Number(c.discount ?? c.value ?? 0),
              min: Number(c.minOrder ?? c.min ?? 0),
              ...(c.maxDiscount ? { maxDiscount: Number(c.maxDiscount) } : {}),
              label: c.label || '',
            },
          ])
      )
    : mapOrArr
  saveLS(KEYS.coupons, map)
  if (sync) {
    api.saveCoupons(map).catch(() => {})
  }
  notify()
  return map
}

// ── Admin session ─────────────────────────────────────────
export const isAdmin = () => loadLS(KEYS.admin, false) === true
export const signInAdmin = async (pin) => {
  const cleanPin = String(pin || '').trim()
  if (!cleanPin) return { success: false, message: 'Please enter your Admin PIN.' }
  try {
    const res = await api.adminLogin(cleanPin)
    if (res?.success) {
      saveLS(KEYS.admin, true)
      saveLS('rs.admin_pin', cleanPin)
      notify()
      return { success: true }
    }
    return { success: false, message: res?.message || 'Invalid Admin PIN.' }
  } catch (err) {
    // If backend rejected PIN (401 / 429), do not fallback to local default
    if (err?.message && !/failed to fetch|network|unreachable|load failed/i.test(err.message)) {
      return { success: false, message: err.message }
    }
    // Offline fallback only when server is unreachable
    if (cleanPin === String(getSettings().adminPin)) {
      saveLS(KEYS.admin, true)
      saveLS('rs.admin_pin', cleanPin)
      notify()
      return { success: true }
    }
    return { success: false, message: 'Invalid Admin PIN.' }
  }
}
export const signOutAdmin = () => {
  saveLS(KEYS.admin, false)
  api.adminLogout()
  notify()
}

// ── Derived stats for the dashboard ───────────────────────
export function stats() {
  const orders = getOrders()
  const products = getProducts()
  const revenue = orders.reduce((a, o) => a + (o.total || 0), 0)
  const items = orders.reduce((a, o) => a + o.items.reduce((s, l) => s + l.qty, 0), 0)
  const lowStock = products.filter((p) => (p.stock ?? 0) <= 40)
  const enquiries = getEnquiries()
  const sold = {}
  for (const o of orders) for (const l of o.items) sold[l.slug] = (sold[l.slug] || 0) + l.qty
  const top = Object.entries(sold)
    .map(([slug, qty]) => ({ qty, product: products.find((p) => p.slug === slug) }))
    .filter((x) => x.product)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5)
  // revenue per day for the last 14 days
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i))
    const next = d.getTime() + 86400000
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      short: d.toLocaleDateString('en-IN', { day: 'numeric' }),
      value: orders.filter((o) => o.placedAt >= d.getTime() && o.placedAt < next).reduce((a, o) => a + o.total, 0),
    }
  })
  return {
    revenue,
    orders: orders.length,
    items,
    aov: orders.length ? Math.round(revenue / orders.length) : 0,
    products: products.length,
    lowStock,
    customers: getUsers().length,
    enquiries: enquiries.length,
    newEnquiries: enquiries.filter((e) => e.status === 'New').length,
    pending: orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length,
    top,
    days,
  }
}
