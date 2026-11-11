import crypto from 'crypto'
import { DEFAULT_FABRIC_OPTIONS, DEFAULT_KIT_PACKAGES } from '../db.js'
import { sanitizeString } from '../middleware/security.js'

export class PricingValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'PricingValidationError'
    this.statusCode = statusCode
  }
}

function sanitizeCustomDetails(details) {
  if (!details || typeof details !== 'object') return null
  const cleanRoster = Array.isArray(details.roster)
    ? details.roster.slice(0, 500).map((p) => ({
        id: sanitizeString(String(p?.id || '')).slice(0, 40),
        name: sanitizeString(String(p?.name || '')).slice(0, 60),
        number: sanitizeString(String(p?.number || '')).slice(0, 10),
        size: sanitizeString(String(p?.size || '')).slice(0, 20),
        sleeve: sanitizeString(String(p?.sleeve || 'Half')).slice(0, 20),
      }))
    : []

  return {
    id: sanitizeString(String(details.id || '')).slice(0, 60),
    teamName: sanitizeString(String(details.teamName || '')).slice(0, 80),
    kitPackage: sanitizeString(String(details.kitPackage || '')).slice(0, 80),
    fontStyle: sanitizeString(String(details.fontStyle || '')).slice(0, 40),
    sponsorText: sanitizeString(String(details.sponsorText || '')).slice(0, 80),
    pattern: sanitizeString(String(details.pattern || '')).slice(0, 40),
    collar: sanitizeString(String(details.collar || '')).slice(0, 40),
    primaryColor: sanitizeString(String(details.primaryColor || '')).slice(0, 30),
    accentColor: sanitizeString(String(details.accentColor || '')).slice(0, 30),
    collarColor: sanitizeString(String(details.collarColor || '')).slice(0, 30),
    fabric: sanitizeString(String(details.fabric || '')).slice(0, 80),
    roster: cleanRoster,
    rosterSummary: sanitizeString(String(details.rosterSummary || '')).slice(0, 120),
    previewImage:
      typeof details.previewImage === 'string' && details.previewImage.startsWith('data:image/')
        ? details.previewImage
        : '',
  }
}

export function resolveVerifiedItemPrice(it, qty, products, settings = {}) {
  if (!it || typeof it !== 'object') {
    throw new PricingValidationError('Invalid cart item')
  }

  // Strictly validate custom studio kits against server customizer fabric & package settings
  if (it.slug === 'rs-custom-team-jersey-kit' && it.customDetails && typeof it.customDetails === 'object') {
    const fabrics =
      Array.isArray(settings.customizerFabrics) && settings.customizerFabrics.length > 0
        ? settings.customizerFabrics
        : DEFAULT_FABRIC_OPTIONS
    const packages =
      Array.isArray(settings.customizerPackages) && settings.customizerPackages.length > 0
        ? settings.customizerPackages
        : DEFAULT_KIT_PACKAGES

    const reqFabric = String(it.customDetails.fabric || it.fabric || '').trim().toLowerCase()
    const reqKit = String(it.customDetails.kitPackage || it.size || '').trim().toLowerCase()

    const matchedFabric = fabrics.find(
      (f) => f.name.toLowerCase() === reqFabric || f.id.toLowerCase() === reqFabric
    )
    const matchedKit = packages.find(
      (k) => k.name.toLowerCase() === reqKit || k.id.toLowerCase() === reqKit
    )

    if (!matchedFabric) {
      throw new PricingValidationError('Invalid fabric selected for custom jersey kit')
    }

    const baseRate = Number(matchedFabric.baseRate) + Number(matchedKit?.extraPrice || 0)
    const pct = qty >= 51 ? 30 : qty >= 26 ? 22 : qty >= 11 ? 15 : 0
    const rate = Math.round(baseRate * (1 - pct / 100))
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new PricingValidationError('Invalid custom kit pricing configuration')
    }
    return rate
  }

  // Standard catalog products MUST exist in the backend catalog — never trust client-supplied prices
  const prod = products.find(
    (p) => (it.slug && p.slug === it.slug) || (it.id != null && p.id === it.id)
  )
  if (!prod) {
    throw new PricingValidationError(`Unknown or unavailable product: ${sanitizeString(String(it.name || it.slug || 'item'))}`)
  }

  if (prod.stock !== undefined && Number(prod.stock) <= 0) {
    throw new PricingValidationError(`Product is currently out of stock: ${prod.name}`)
  }

  // Support verified fabricOptions rate override if item carries a matching option
  if (Array.isArray(prod.fabricOptions) && prod.fabricOptions.length > 0 && it.fabric) {
    const matchedOpt = prod.fabricOptions.find(
      (f) => String(f.name).toLowerCase().trim() === String(it.fabric).toLowerCase().trim()
    )
    if (matchedOpt && Number(matchedOpt.rate || matchedOpt.price) > 0) {
      return Number(matchedOpt.rate || matchedOpt.price)
    }
  }

  const catalogPrice = Number(prod.price)
  if (!Number.isFinite(catalogPrice) || catalogPrice <= 0) {
    throw new PricingValidationError(`Invalid catalog price for product: ${prod.name}`)
  }
  return catalogPrice
}

export function computeOrderPricing(items = [], couponCode = null, settings = {}, coupons = [], products = []) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new PricingValidationError('Order must contain at least 1 item')
  }
  if (items.length > 100) {
    throw new PricingValidationError('Too many line items in a single order')
  }

  const resolvedItems = items.map((it) => {
    const rawQty = Number(it?.qty)
    const qty = Number.isInteger(rawQty) ? rawQty : Math.floor(rawQty)
    if (!Number.isFinite(qty) || qty < 1 || qty > 5000) {
      throw new PricingValidationError('Item quantity must be a whole number between 1 and 5000')
    }

    const verifiedPrice = resolveVerifiedItemPrice(it, qty, products, settings)
    const cleanCustom =
      it.slug === 'rs-custom-team-jersey-kit' && it.customDetails
        ? sanitizeCustomDetails(it.customDetails)
        : null

    return {
      key: sanitizeString(
        String(it.key || `${it.slug || it.id || 'item'}__${it.color || '-'}__${it.size || '-'}__${it.fabric || '-'}`)
      ).slice(0, 180),
      id: it.id,
      slug: sanitizeString(String(it.slug || '')).slice(0, 120),
      name: sanitizeString(String(it.name || '')).slice(0, 160),
      color: sanitizeString(String(it.color || '')).slice(0, 60),
      size: sanitizeString(String(it.size || '')).slice(0, 60),
      fabric: sanitizeString(String(it.fabric || 'Standard')).slice(0, 80),
      price: verifiedPrice,
      qty,
      image: typeof it.image === 'string' && !it.image.startsWith('javascript:') ? it.image.slice(0, 500) : '',
      ...(cleanCustom ? { customDetails: cleanCustom } : {}),
    }
  })

  const subtotal = resolvedItems.reduce((acc, it) => acc + it.price * it.qty, 0)

  let discount = 0
  let appliedCoupon = null
  if (couponCode) {
    const cleanCode = String(couponCode).trim().toUpperCase().slice(0, 30)
    const couponList = Array.isArray(coupons)
      ? coupons
      : Object.entries(coupons || {}).map(([code, c]) => ({ code, ...c }))
    const matched = couponList.find((c) => String(c.code || '').toUpperCase() === cleanCode)
    const minOrder = Number(matched?.minOrder ?? matched?.min ?? 0)
    if (matched && subtotal >= minOrder) {
      const rate = Number(matched.discount ?? matched.value ?? 0)
      if (matched.type === 'percent' || matched.type === 'pct') {
        const raw = Math.round((subtotal * rate) / 100)
        discount = matched.maxDiscount ? Math.min(Number(matched.maxDiscount), raw) : raw
      } else {
        discount = Math.min(subtotal, rate)
      }
      appliedCoupon = cleanCode
    }
  }

  const taxableAmount = Math.max(0, subtotal - discount)
  const freeAbove = Number(settings.freeShipAbove ?? 999)
  const shipRate = Number(settings.shippingFee ?? 79)
  const shippingFee = subtotal === 0 || taxableAmount >= freeAbove ? 0 : shipRate
  const tax = Math.round(taxableAmount * 0.05)
  const total = taxableAmount + shippingFee

  return { resolvedItems, subtotal, discount, appliedCoupon, shippingFee, tax, total }
}

// Compute cryptographic cart fingerprint to prevent item-swap after Razorpay order creation
export function computeCartFingerprint(pricing, secret) {
  const canonical = {
    total: pricing.total,
    coupon: pricing.appliedCoupon || '',
    items: pricing.resolvedItems.map((it) => ({
      slug: it.slug || it.id,
      price: it.price,
      qty: it.qty,
      fabric: it.fabric || '',
    })),
  }
  return crypto
    .createHmac('sha256', String(secret || 'rs_cart_bind'))
    .update(JSON.stringify(canonical))
    .digest('hex')
    .slice(0, 32)
}

