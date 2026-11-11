import { createContext, useContext, useEffect, useMemo, useReducer, useState, useCallback } from 'react'
import { loadLS, saveLS, uid, deliveryDate, normalizeOrder } from '../lib/utils'
import { getCoupons, getSettings, saveSettings, saveCoupons, addEnquiry as dbAddEnquiry, saveProducts, subscribe as dbSubscribe } from '../lib/db'
import { api as backendApi } from '../lib/api'

const INITIAL_SETTINGS = getSettings()
const { freeShipAbove: DEFAULT_FREE_SHIP_ABOVE, shippingFee: DEFAULT_SHIPPING_FEE, codFee: DEFAULT_COD_FEE } = INITIAL_SETTINGS

const StoreContext = createContext(null)

const initial = () => {
  const rawUsers = loadLS('rs.users', [])
  const seenEmails = new Set()
  const cleanUsers = Array.isArray(rawUsers)
    ? rawUsers.filter((u) => {
        if (!u || !u.email) return false
        const em = String(u.email).toLowerCase().trim()
        if (seenEmails.has(em)) return false
        seenEmails.add(em)
        return true
      })
    : []

  return {
    cart: loadLS('rs.cart', []),
    wishlist: loadLS('rs.wishlist', []),
    user: loadLS('rs.user', null),
    users: cleanUsers,
    orders: loadLS('rs.orders', []),
    addresses: loadLS('rs.addresses', []),
    coupon: loadLS('rs.coupon', null),
    recent: loadLS('rs.recent', []),
  }
}

const lineKey = (slug, color, size, fabric) => `${slug}__${color || '-'}__${size || '-'}__${fabric || '-'}`

function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { product, color, size, qty = 1, fabric, price, customDetails } = action
      const unitPrice = price != null ? price : product.price
      const key = customDetails?.id || lineKey(product.slug, color, size, fabric)
      const existing = state.cart.find((l) => l.key === key)
      const cart = existing
        ? state.cart.map((l) => (l.key === key ? { ...l, qty: l.customDetails ? l.qty + qty : Math.min(10, l.qty + qty) } : l))
        : [
            ...state.cart,
            {
              key,
              slug: product.slug,
              name: customDetails?.teamName ? `${product.name}` : (fabric ? `${product.name} (${fabric})` : product.name),
              price: unitPrice,
              mrp: product.mrp || unitPrice,
              image: customDetails?.previewImage || product.colors?.find((c) => c.name === color)?.image || product.image,
              color,
              size,
              fabric,
              qty,
              customDetails,
            },
          ]
      return { ...state, cart }
    }
    case 'SET_QTY':
      return {
        ...state,
        cart: state.cart.map((l) =>
          l.key === action.key
            ? { ...l, qty: Math.max(1, l.customDetails ? action.qty : Math.min(10, action.qty)) }
            : l
        ),
      }
    case 'REMOVE':
      return { ...state, cart: state.cart.filter((l) => l.key !== action.key) }
    case 'CLEAR_CART':
      return { ...state, cart: [], coupon: null }
    case 'TOGGLE_WISH':
      return {
        ...state,
        wishlist: state.wishlist.includes(action.slug) ? state.wishlist.filter((s) => s !== action.slug) : [action.slug, ...state.wishlist],
      }
    case 'SET_COUPON':
      return { ...state, coupon: action.code }
    case 'LOGIN':
      return { ...state, user: action.user }
    case 'REGISTER': {
      const email = action.user?.email ? String(action.user.email).toLowerCase().trim() : null
      const idx = email ? state.users.findIndex((u) => u.email && String(u.email).toLowerCase().trim() === email) : -1
      const users = idx >= 0
        ? state.users.map((u, i) => (i === idx ? { ...u, ...action.user } : u))
        : [...state.users, action.user]
      return { ...state, users, user: action.user }
    }
    case 'UPDATE_USER': {
      const user = { ...state.user, ...action.patch }
      return { ...state, user, users: state.users.map((u) => (u.email === user.email ? user : u)) }
    }
    case 'LOGOUT':
      return { ...state, user: null }
    case 'ADD_ADDRESS':
      return { ...state, addresses: [action.address, ...state.addresses] }
    case 'REMOVE_ADDRESS':
      return { ...state, addresses: state.addresses.filter((a) => a.id !== action.id) }
    case 'PLACE_ORDER':
      return { ...state, orders: [action.order, ...state.orders], cart: [], coupon: null }
    case 'VIEWED':
      return { ...state, recent: [action.slug, ...state.recent.filter((s) => s !== action.slug)].slice(0, 12) }
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initial)
  const [settings, setSettingsState] = useState(() => getSettings())
  const [coupons, setCouponsState] = useState(() => getCoupons())
  const [toasts, setToasts] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    return dbSubscribe(() => {
      setSettingsState(getSettings())
      setCouponsState(getCoupons())
    })
  }, [])

  useEffect(() => saveLS('rs.cart', state.cart), [state.cart])
  useEffect(() => saveLS('rs.wishlist', state.wishlist), [state.wishlist])
  useEffect(() => saveLS('rs.user', state.user), [state.user])
  useEffect(() => saveLS('rs.users', state.users), [state.users])
  useEffect(() => saveLS('rs.orders', state.orders), [state.orders])
  useEffect(() => saveLS('rs.addresses', state.addresses), [state.addresses])
  useEffect(() => saveLS('rs.coupon', state.coupon), [state.coupon])
  useEffect(() => saveLS('rs.recent', state.recent), [state.recent])

  // Sync logged in user profile from server if token exists
  useEffect(() => {
    const token = localStorage.getItem('rs.auth_token')
    if (token) {
      backendApi.getMe()
        .then((res) => {
          if (res.success && res.user) {
            dispatch({ type: 'LOGIN', user: res.user })
          }
        })
        .catch(() => {
          localStorage.removeItem('rs.auth_token')
        })
    }
  }, [])

  // Auto-fetch products, settings & coupons from server on mount so ALL devices/incognito see live shipping & rates
  useEffect(() => {
    backendApi.getProducts()
      .then((res) => {
        if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          saveProducts(res.data)
        }
      })
      .catch(() => {})

    backendApi.getSettings()
      .then((res) => {
        if (res && res.success && res.data) {
          saveSettings(res.data, { sync: false })
        }
      })
      .catch(() => {})

    backendApi.getCoupons()
      .then((res) => {
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          saveCoupons(res.data, { sync: false })
        }
      })
      .catch(() => {})
  }, [])

  const toast = useCallback((message, opts = {}) => {
    const id = uid()
    setToasts((t) => [...t, { id, message, ...opts }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts.duration || 2800)
  }, [])

  const totals = useMemo(() => {
    const activeCoupons = coupons || getCoupons()
    const activeSettings = settings || getSettings()
    const freeAbove = Number(activeSettings.freeShipAbove ?? DEFAULT_FREE_SHIP_ABOVE)
    const shipRate = Number(activeSettings.shippingFee ?? DEFAULT_SHIPPING_FEE)
    const subtotal = state.cart.reduce((a, l) => a + l.price * l.qty, 0)
    const mrpTotal = state.cart.reduce((a, l) => a + (l.mrp || l.price) * l.qty, 0)
    const count = state.cart.reduce((a, l) => a + l.qty, 0)
    let discount = 0
    let couponError = null
    if (state.coupon) {
      const c = activeCoupons[state.coupon]
      const minOrd = Number(c?.min ?? c?.minOrder ?? 0)
      if (!c) couponError = 'Invalid coupon'
      else if (subtotal < minOrd) couponError = `Add ${'₹' + (minOrd - subtotal).toLocaleString('en-IN')} more to use ${state.coupon}`
      else {
        const val = Number(c.value ?? c.discount ?? 0)
        if (c.type === 'pct' || c.type === 'percent') {
          const raw = Math.round((subtotal * val) / 100)
          discount = c.maxDiscount ? Math.min(Number(c.maxDiscount), raw) : raw
        } else {
          discount = Math.min(subtotal, val)
        }
      }
    }
    const shipping = subtotal === 0 || subtotal - discount >= freeAbove ? 0 : shipRate
    return { subtotal, mrpTotal, count, discount, couponError, shipping, total: subtotal - discount + shipping, savings: mrpTotal - subtotal + discount }
  }, [state.cart, state.coupon, settings, coupons])

  const api = useMemo(
    () => ({
      ...state,
      totals,
      toasts,
      cartOpen, setCartOpen, searchOpen, setSearchOpen, menuOpen, setMenuOpen,
      toast,
      addToCart(product, color, size, qty = 1, { open = true, fabric, price, customDetails } = {}) {
        dispatch({ type: 'ADD', product, color, size, qty, fabric, price, customDetails })
        if (open) setCartOpen(true)
        else toast(`${product.name}${customDetails?.teamName ? ` (${customDetails.teamName})` : ''} added to bag`)
      },
      setQty: (key, qty) => dispatch({ type: 'SET_QTY', key, qty }),
      removeLine: (key) => dispatch({ type: 'REMOVE', key }),
      clearCart: () => dispatch({ type: 'CLEAR_CART' }),
      toggleWish(slug, name) {
        const wasIn = state.wishlist.includes(slug)
        dispatch({ type: 'TOGGLE_WISH', slug })
        toast(wasIn ? 'Removed from wishlist' : `${name || 'Item'} saved to wishlist`)
      },
      isWished: (slug) => state.wishlist.includes(slug),
      applyCoupon(code) {
        const c = code.trim().toUpperCase()
        if (!c) return dispatch({ type: 'SET_COUPON', code: null })
        const activeCoupons = getCoupons()
        if (!activeCoupons[c]) {
          toast('That coupon code is not valid', { tone: 'error' })
          return false
        }
        dispatch({ type: 'SET_COUPON', code: c })
        toast(`Coupon ${c} applied`)
        return true
      },
      removeCoupon: () => dispatch({ type: 'SET_COUPON', code: null }),
      async login(email, password) {
        try {
          const res = await backendApi.login(email, password)
          if (res.success && res.user) {
            localStorage.setItem('rs.auth_token', res.token)
            dispatch({ type: 'LOGIN', user: res.user })
            toast(`Welcome back, ${res.user.name.split(' ')[0]}`)
            return null
          }
        } catch (err) {
          // Fallback to local accounts if backend is unreachable or local testing
          const u = state.users.find((x) => x.email.toLowerCase() === email.toLowerCase())
          if (u && u.password === password) {
            dispatch({ type: 'LOGIN', user: u })
            toast(`Welcome back, ${u.name.split(' ')[0]}`)
            return null
          }
          return err.message || 'Incorrect email or password'
        }
      },
      async register(name, email, password, phone) {
        try {
          const res = await backendApi.register(name, email, phone, password)
          if (res.success && res.user) {
            localStorage.setItem('rs.auth_token', res.token)
            dispatch({ type: 'REGISTER', user: res.user })
            toast(`Account created. Welcome, ${name.split(' ')[0]}!`)
            return null
          }
        } catch (err) {
          if (state.users.some((x) => x.email.toLowerCase() === email.toLowerCase())) {
            return 'An account with this email already exists'
          }
          const user = { name, email, password, phone, createdAt: Date.now() }
          dispatch({ type: 'REGISTER', user })
          toast(`Account created. Welcome, ${name.split(' ')[0]}!`)
          return null
        }
      },
      updateUser: (patch) => dispatch({ type: 'UPDATE_USER', patch }),
      logout() {
        localStorage.removeItem('rs.auth_token')
        dispatch({ type: 'LOGOUT' })
        toast('You have been logged out')
      },
      addAddress: (address) => dispatch({ type: 'ADD_ADDRESS', address: { id: uid(), ...address } }),
      removeAddress: (id) => dispatch({ type: 'REMOVE_ADDRESS', id }),
      placeOrder({ address, payment, backendOrder }) {
        const codFee = String(payment || '').toLowerCase() === 'cod' ? Number(settings?.codFee ?? DEFAULT_COD_FEE) : 0
        const pin = address?.pincode || address?.pin || ''
        const expDate = /^\d{6}$/.test(pin) ? deliveryDate(+pin[0] <= 4 ? 4 : 6) : deliveryDate(5)
        const order = normalizeOrder(
          backendOrder
            ? {
                ...backendOrder,
                placedAt: backendOrder.placedAt || (backendOrder.createdAt ? new Date(backendOrder.createdAt).getTime() : Date.now()),
                items: backendOrder.items && backendOrder.items.length > 0 ? backendOrder.items : state.cart,
                address: { ...address, ...(backendOrder.address || {}) },
                payment: backendOrder.payment || payment || 'razorpay',
                email: backendOrder.email || address?.email || state.user?.email || '',
                expectedDelivery: backendOrder.expectedDelivery || expDate,
                courier: backendOrder.courier || '',
                trackingNumber: backendOrder.trackingNumber || '',
              }
            : {
                id: 'RS-ORD-' + Math.floor(1000 + Math.random() * 9000),
                placedAt: Date.now(),
                items: state.cart,
                address,
                payment: payment || 'COD',
                coupon: totals.discount ? state.coupon : null,
                subtotal: totals.subtotal,
                discount: totals.discount,
                shipping: totals.shipping,
                codFee,
                total: totals.total + codFee,
                status: 'Placed',
                email: state.user?.email || address.email,
                expectedDelivery: expDate,
                courier: '',
                trackingNumber: '',
              }
        )
        dispatch({ type: 'PLACE_ORDER', order })

        // Asynchronously sync with Node.js backend if not already created
        if (!backendOrder) {
          backendApi.createOrder({
              customer: {
                name: address.name,
                phone: address.phone,
                email: address.email || state.user?.email || '',
                line1: address.line1 || '',
                line2: address.line2 || '',
                address: address.line1 + (address.line2 ? ', ' + address.line2 : ''),
                city: address.city || 'Chapra',
                state: address.state || 'Bihar',
                pincode: address.pincode || address.pin || '',
                type: address.type || 'Home',
              },
              items: state.cart.map((it) => ({
                key: it.key,
                id: it.id,
                slug: it.slug,
                name: it.name,
                color: it.color,
                size: it.size,
                fabric: it.fabric || 'Standard',
                price: it.price,
                qty: it.qty,
                image: it.image,
                ...(it.customDetails ? { customDetails: it.customDetails } : {}),
              })),
              paymentMethod: String(payment || 'COD').toUpperCase(),
              couponCode: totals.discount ? state.coupon : null,
            }).catch((err) => console.warn('Node backend sync error:', err))
        }

        return order
      },
      markViewed: (slug) => dispatch({ type: 'VIEWED', slug }),
      submitEnquiry: (e) => {
        dbAddEnquiry(e)
        backendApi.createEnquiry(e).catch(() => {})
      },
      settings,
      coupons,
    }),
    [state, settings, coupons, totals, toasts, cartOpen, searchOpen, menuOpen, toast]
  )

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
