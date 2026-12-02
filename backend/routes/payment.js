import { Router } from 'express'
import crypto from 'crypto'
import Razorpay from 'razorpay'
import { db } from '../db.js'
import { sendOrderConfirmationEmail } from '../utils/mailer.js'
import { sendOrderWhatsAppNotification } from '../utils/whatsapp.js'
import { sanitizeString, paymentRateLimiter } from '../middleware/security.js'
import { computeOrderPricing, computeCartFingerprint, PricingValidationError } from '../utils/pricing.js'

export const paymentRouter = Router()

// Read Razorpay credentials dynamically from environment variables
export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID ? String(process.env.RAZORPAY_KEY_ID).trim() : ''
  const keySecret = process.env.RAZORPAY_KEY_SECRET ? String(process.env.RAZORPAY_KEY_SECRET).trim() : ''
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ? String(process.env.RAZORPAY_WEBHOOK_SECRET).trim() : ''
  const isConfigured = Boolean(
    keyId &&
    keySecret &&
    !keyId.includes('<') &&
    !keySecret.includes('<') &&
    !keyId.includes('xxxx') &&
    !keySecret.includes('yyyy') &&
    (keyId.startsWith('rzp_live_') || keyId.startsWith('rzp_test_'))
  )
  const keyType = !isConfigured ? 'dummy' : keyId.startsWith('rzp_live_') ? 'live' : 'test'

  return { keyId, keySecret, webhookSecret, isConfigured, keyType }
}

function getRazorpayClient(keyId, keySecret) {
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  })
}

function timingSafeHexCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8')
  const bufB = Buffer.from(String(b || ''), 'utf8')
  if (bufA.length === 0 || bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

// GET /api/payment/config - Public Status & Key ID for frontend (never exposes secret)
paymentRouter.get('/config', (req, res) => {
  const { keyId, isConfigured, keyType } = getRazorpayConfig()
  res.json({
    success: true,
    isConfigured,
    mode: isConfigured ? 'live' : 'dummy',
    keyType,
    key_id: isConfigured ? keyId : null,
    gateway: 'Razorpay',
    message: isConfigured
      ? keyType === 'live'
        ? 'Razorpay Live credentials active'
        : 'Razorpay Test credentials active'
      : 'Razorpay running in dummy/test mode (Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env for real payments)',
  })
})

// POST /api/payment/create-order - Create Authoritative Razorpay Order
paymentRouter.post('/create-order', paymentRateLimiter, async (req, res) => {
  try {
    const { currency = 'INR', receipt, notes, items, couponCode } = req.body

    if (String(currency || 'INR').trim().toUpperCase() !== 'INR') {
      return res.status(400).json({ success: false, message: 'Only INR currency is supported' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items are required to initiate payment' })
    }

    const { keyId, keySecret, isConfigured, keyType } = getRazorpayConfig()
    const settings = db.getSettings()
    const coupons = db.getCoupons()
    const products = db.getProducts()

    // Strictly compute payable amount from backend catalog/settings (never trust client amount)
    const pricing = computeOrderPricing(items, couponCode, settings, coupons, products)
    const payableAmount = pricing.total

    if (!Number.isFinite(payableAmount) || payableAmount < 1) {
      return res.status(400).json({ success: false, message: 'Valid payable amount (minimum ₹1) is required' })
    }

    const amountInPaise = Math.round(payableAmount * 100)
    const cartHash = computeCartFingerprint(pricing, keySecret || process.env.JWT_SECRET)

    // REAL RAZORPAY ORDER (Live or Test keys)
    if (isConfigured) {
      try {
        const razorpay = getRazorpayClient(keyId, keySecret)

        const cleanNotes = {}
        if (notes && typeof notes === 'object') {
          if (notes.customerName) cleanNotes.customerName = sanitizeString(String(notes.customerName)).slice(0, 80)
          if (notes.customerPhone) cleanNotes.customerPhone = String(notes.customerPhone).replace(/\D/g, '').slice(-10)
          if (notes.customerEmail) cleanNotes.customerEmail = sanitizeString(String(notes.customerEmail)).slice(0, 80)
        }
        cleanNotes.store = 'Rishikar Sports'
        cleanNotes.cart_hash = cartHash
        cleanNotes.expected_paise = String(amountInPaise)

        const options = {
          amount: amountInPaise,
          currency: 'INR',
          receipt: sanitizeString(String(receipt || `rcpt_${Date.now()}`)).slice(0, 40),
          payment_capture: 1,
          notes: cleanNotes,
        }

        const rzpOrder = await razorpay.orders.create(options)

        return res.json({
          success: true,
          isConfigured: true,
          mode: 'live',
          keyType,
          order_id: rzpOrder.id,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          key_id: keyId,
        })
      } catch (err) {
        console.error('[Razorpay Order Error]', err)
        const desc = err?.error?.description || err?.message || 'Error creating Razorpay order'
        const statusCode = Number(err?.statusCode) >= 400 && Number(err?.statusCode) < 500 ? Number(err.statusCode) : 502
        return res.status(statusCode).json({
          success: false,
          message: `Razorpay gateway error: ${desc}`,
        })
      }
    }

    // DUMMY / SIMULATION ORDER (Only when keys are not configured)
    const dummyOrderId = `order_dummy_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`
    return res.json({
      success: true,
      isConfigured: false,
      mode: 'dummy',
      keyType: 'dummy',
      order_id: dummyOrderId,
      amount: amountInPaise,
      currency: 'INR',
      key_id: 'rzp_test_dummy',
      notice: 'Running in simulated dummy mode. Add Razorpay keys to .env to take real payments.',
    })
  } catch (err) {
    if (err instanceof PricingValidationError) {
      return res.status(err.statusCode).json({ success: false, message: err.message })
    }
    console.error('[Payment Create Order Error]', err)
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/payment/verify - Verify Signature, Cart Integrity, Capture Status & Finalize Order
paymentRouter.post('/verify', paymentRateLimiter, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderDetails,
    } = req.body

    const { keyId, keySecret, isConfigured, keyType } = getRazorpayConfig()
    let rzpPayment = null
    let rzpOrder = null

    if (!orderDetails || !orderDetails.customer || !Array.isArray(orderDetails.items) || orderDetails.items.length === 0) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: 'Complete orderDetails (customer and items) are required for verification',
      })
    }

    const { customer, items, couponCode, notes, expectedDelivery } = orderDetails
    const cleanPhone = String(customer.phone || '').replace(/\D/g, '').slice(-10)
    const streetLine1 = sanitizeString(String(customer.line1 || customer.address || '')).slice(0, 200)
    if (!customer.name || cleanPhone.length !== 10 || !streetLine1) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: 'Valid customer name, 10-digit phone, and delivery address are required',
      })
    }

    const settings = db.getSettings()
    const coupons = db.getCoupons()
    const products = db.getProducts()

    // Authoritatively compute expected pricing from backend catalog & settings
    const pricing = computeOrderPricing(items, couponCode, settings, coupons, products)

    // 1. Cryptographic + Razorpay API Verification (Strict in Live/Test mode)
    if (isConfigured) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required for verification',
        })
      }

      const body = `${razorpay_order_id}|${razorpay_payment_id}`
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(body.toString())
        .digest('hex')

      if (!timingSafeHexCompare(expectedSignature, razorpay_signature)) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: 'Payment verification failed: Invalid signature',
        })
      }

      // 1b. Idempotency check (prevents duplicate orders / replay reuse of same payment or order ID)
      const existingOrder = db.getOrders().find(
        (o) =>
          o.paymentDetails?.razorpay_payment_id === razorpay_payment_id ||
          o.paymentDetails?.razorpay_order_id === razorpay_order_id
      )
      if (existingOrder) {
        return res.json({
          success: true,
          verified: true,
          mode: 'live',
          keyType,
          order: existingOrder,
          message: 'Payment already verified',
        })
      }

      // 1c. Verify directly with Razorpay API: Payment + Order + Currency + Amount + Cart Fingerprint
      try {
        const razorpay = getRazorpayClient(keyId, keySecret)
        const [fetchedPayment, fetchedOrder] = await Promise.all([
          razorpay.payments.fetch(razorpay_payment_id),
          razorpay.orders.fetch(razorpay_order_id),
        ])
        rzpPayment = fetchedPayment
        rzpOrder = fetchedOrder

        if (!rzpPayment || rzpPayment.order_id !== razorpay_order_id) {
          return res.status(400).json({
            success: false,
            verified: false,
            message: 'Payment verification failed: Order ID mismatch on Razorpay',
          })
        }

        if (String(rzpPayment.currency || '').toUpperCase() !== 'INR') {
          return res.status(400).json({
            success: false,
            verified: false,
            message: `Invalid payment currency (${rzpPayment.currency}); expected INR`,
          })
        }

        if (rzpPayment.status === 'authorized') {
          rzpPayment = await razorpay.payments.capture(
            razorpay_payment_id,
            rzpPayment.amount,
            'INR'
          )
        }

        if (rzpPayment.status !== 'captured') {
          return res.status(400).json({
            success: false,
            verified: false,
            message: `Payment not captured on Razorpay (status: ${rzpPayment.status})`,
          })
        }

        // Strict exact paid-amount verification (zero underpayment tolerance)
        const expectedPaise = Math.round(pricing.total * 100)
        if (Number(rzpPayment.amount) < expectedPaise || Number(rzpOrder?.amount || 0) < expectedPaise) {
          return res.status(400).json({
            success: false,
            verified: false,
            message: `Paid amount (₹${Number(rzpPayment.amount) / 100}) is less than verified order total (₹${pricing.total})`,
          })
        }

        // Cart-swap prevention: verify the cart matches the cryptographic fingerprint stored at /create-order
        if (rzpOrder?.notes?.cart_hash) {
          const submittedHash = computeCartFingerprint(pricing, keySecret || process.env.JWT_SECRET)
          if (!timingSafeHexCompare(rzpOrder.notes.cart_hash, submittedHash)) {
            return res.status(400).json({
              success: false,
              verified: false,
              message: 'Order items mismatch with the initiated Razorpay transaction',
            })
          }
        }
      } catch (rzpErr) {
        console.error('[Razorpay Fetch/Capture Error]', rzpErr)
        return res.status(502).json({
          success: false,
          verified: false,
          message: rzpErr?.error?.description || rzpErr?.message || 'Failed to verify payment with Razorpay servers',
        })
      }
    }

    // 2. Register Order directly into MySQL & local store
    const streetLine2 = sanitizeString(String(customer.line2 || '')).slice(0, 150)
    const combinedAddress = [streetLine1, streetLine2].filter(Boolean).join(', ')
    const cleanEmail = customer.email
      ? String(customer.email).trim().toLowerCase().slice(0, 120)
      : (rzpPayment?.email ? String(rzpPayment.email).trim().toLowerCase().slice(0, 120) : '')

    const nowMs = Date.now()
    const nowIso = new Date(nowMs).toISOString()
    const randomSuffix = Math.floor(1000 + Math.random() * 9000)
    const orderId = `RS-ORD-${randomSuffix}`

    const methodLabel = isConfigured
      ? rzpPayment?.method
        ? `Razorpay (${String(rzpPayment.method).toUpperCase()})`
        : 'Razorpay (Online)'
      : 'Online (Test Mode)'

    const customerObj = {
      name: sanitizeString(String(customer.name)).slice(0, 120),
      phone: cleanPhone,
      email: cleanEmail,
      address: combinedAddress,
      line1: streetLine1,
      line2: streetLine2,
      city: sanitizeString(String(customer.city || 'Chapra')).slice(0, 80),
      state: sanitizeString(String(customer.state || 'Bihar')).slice(0, 80),
      pincode: String(customer.pincode || customer.pin || '').replace(/\D/g, '').slice(0, 6),
      type: sanitizeString(String(customer.type || 'Home')).slice(0, 20),
    }

    const createdOrder = {
      id: orderId,
      orderNumber: String(randomSuffix),
      createdAt: nowIso,
      placedAt: nowMs,
      email: cleanEmail,
      customer: customerObj,
      address: customerObj,
      items: pricing.resolvedItems,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      coupon: pricing.appliedCoupon,
      shippingFee: pricing.shippingFee,
      shipping: pricing.shippingFee,
      codFee: 0,
      tax: pricing.tax,
      total: pricing.total,
      payment: isConfigured ? 'razorpay' : 'online',
      paymentMethod: methodLabel,
      paymentStatus: 'Paid',
      paymentDetails: {
        gateway: 'Razorpay',
        mode: isConfigured ? 'live' : 'dummy',
        keyType,
        method: rzpPayment?.method || null,
        razorpay_order_id: razorpay_order_id || null,
        razorpay_payment_id: razorpay_payment_id || `pay_dummy_${nowMs}`,
        amountPaid: rzpPayment ? Number(rzpPayment.amount) / 100 : pricing.total,
        currency: 'INR',
        paidAt: nowIso,
      },
      expectedDelivery: expectedDelivery ? sanitizeString(String(expectedDelivery)).slice(0, 60) : '',
      status: 'Placed',
      notes: notes ? sanitizeString(String(notes)).slice(0, 500) : '',
      timeline: [
        {
          title: 'Payment Received',
          time: nowIso,
          desc: isConfigured
            ? `Payment (${razorpay_payment_id}) verified via Razorpay.`
            : 'Online payment verified in simulated test mode.',
        },
        {
          title: 'Order Placed',
          time: nowIso,
          desc: 'Order confirmed and registered in production system.',
        },
      ],
    }

    // Save atomically without overwriting existing orders
    db.upsertOrder(createdOrder)

    // Deduct stock
    let productsUpdated = false
    pricing.resolvedItems.forEach((it) => {
      const p = products.find((prod) => (it.slug && prod.slug === it.slug) || (it.id != null && prod.id === it.id))
      if (p && p.stock !== undefined) {
        p.stock = Math.max(0, p.stock - it.qty)
        productsUpdated = true
      }
    })
    if (productsUpdated) {
      db.saveProducts(products)
    }

    // Send confirmation email asynchronously
    sendOrderConfirmationEmail(createdOrder).catch((err) =>
      console.error('[Payment Email Error]', err.message)
    )

    // Send WhatsApp confirmation asynchronously
    sendOrderWhatsAppNotification(createdOrder).catch((err) =>
      console.warn('[Payment WhatsApp Error]', err.message)
    )

    res.json({
      success: true,
      verified: true,
      mode: isConfigured ? 'live' : 'dummy',
      keyType,
      order: createdOrder,
      message: isConfigured
        ? 'Payment verified successfully via Razorpay'
        : 'Payment simulated successfully in test mode',
    })
  } catch (err) {
    if (err instanceof PricingValidationError) {
      return res.status(err.statusCode).json({ success: false, verified: false, message: err.message })
    }
    console.error('[Payment Verification Error]', err)
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/payment/webhook - Dedicated Razorpay Webhook (requires separate RAZORPAY_WEBHOOK_SECRET)
paymentRouter.post('/webhook', (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature']
    const { webhookSecret, isConfigured } = getRazorpayConfig()

    if (!isConfigured || !webhookSecret) {
      return res.status(503).json({ success: false, message: 'Razorpay webhook secret not configured' })
    }

    if (!signature || !req.rawBody) {
      return res.status(400).json({ success: false, message: 'Missing webhook signature or body' })
    }

    const expected = crypto.createHmac('sha256', webhookSecret).update(req.rawBody).digest('hex')
    if (!timingSafeHexCompare(expected, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' })
    }

    const event = req.body?.event
    const paymentEntity = req.body?.payload?.payment?.entity
    const orderEntity = req.body?.payload?.order?.entity

    if ((event === 'payment.captured' || event === 'order.paid') && paymentEntity) {
      const rzpOrderId = paymentEntity.order_id || orderEntity?.id
      const rzpPaymentId = paymentEntity.id
      const existing = db.getOrders().find(
        (o) =>
          o.paymentDetails?.razorpay_payment_id === rzpPaymentId ||
          (rzpOrderId && o.paymentDetails?.razorpay_order_id === rzpOrderId)
      )

      if (existing && existing.paymentStatus !== 'Paid') {
        existing.paymentStatus = 'Paid'
        existing.paymentDetails = {
          ...(existing.paymentDetails || {}),
          gateway: 'Razorpay',
          method: paymentEntity.method || existing.paymentDetails?.method || null,
          razorpay_order_id: rzpOrderId || existing.paymentDetails?.razorpay_order_id,
          razorpay_payment_id: rzpPaymentId,
          amountPaid: Number(paymentEntity.amount) / 100,
          paidAt: new Date().toISOString(),
        }
        existing.timeline = [
          ...(existing.timeline || []),
          { title: 'Payment Confirmed (Webhook)', time: new Date().toISOString(), desc: `Razorpay payment ${rzpPaymentId} captured.` },
        ]
        db.upsertOrder(existing)
      }
    }

    res.json({ success: true, received: true })
  } catch (err) {
    console.error('[Razorpay Webhook Error]', err)
    res.status(500).json({ success: false, message: err.message })
  }
})
