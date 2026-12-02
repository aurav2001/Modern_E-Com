import { Router } from 'express'
import { db } from '../db.js'
import { requireAdmin, optionalAuth, isAdminRequest } from '../middleware/auth.js'
import { sendOrderConfirmationEmail } from '../utils/mailer.js'
import { sendOrderWhatsAppNotification, sendOrderStatusWhatsApp } from '../utils/whatsapp.js'
import { orderRateLimiter, sanitizeString } from '../middleware/security.js'
import { computeOrderPricing, PricingValidationError } from '../utils/pricing.js'

export const orderRouter = Router()

// GET /api/orders - List orders (Admin gets all, customer gets only their own)
orderRouter.get('/', optionalAuth, (req, res) => {
  try {
    let orders = db.getOrders()
    const { status, phone, search } = req.query
    const isAdmin = isAdminRequest(req)

    // Unauthenticated or non-admin access
    if (!isAdmin) {
      if (req.user?.email || req.user?.phone) {
        orders = orders.filter(
          (o) =>
            (req.user.email && o.customer?.email?.toLowerCase() === req.user.email.toLowerCase()) ||
            (req.user.phone && o.customer?.phone === req.user.phone)
        )
      } else {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to view order history',
        })
      }
    } else {
      // Admin filters
      if (status) {
        orders = orders.filter((o) => o.status.toLowerCase() === status.toLowerCase())
      }
      if (phone) {
        orders = orders.filter((o) => o.customer && o.customer.phone.includes(phone))
      }
      if (search) {
        const q = search.toLowerCase()
        orders = orders.filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            (o.customer?.name && o.customer.name.toLowerCase().includes(q)) ||
            (o.customer?.phone && o.customer.phone.includes(q))
        )
      }
    }

    res.json({
      success: true,
      total: orders.length,
      data: orders,
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/orders/:id - Single order tracking (Protects private customer data)
orderRouter.get('/:id', optionalAuth, (req, res) => {
  try {
    const orders = db.getOrders()
    const { id } = req.params
    const order = orders.find((o) => o.id === id || o.orderNumber === id)

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' })
    }

    const isAdmin = isAdminRequest(req)
    const reqPhone = req.query.phone ? String(req.query.phone).replace(/\D/g, '') : null
    const isOwner =
      (req.user?.email && order.customer?.email?.toLowerCase() === req.user.email.toLowerCase()) ||
      (req.user?.phone && order.customer?.phone === req.user.phone) ||
      (reqPhone && order.customer?.phone && order.customer.phone.replace(/\D/g, '').endsWith(reqPhone.slice(-10)))

    // If caller is Admin or verified owner, return complete order with full address
    if (isAdmin || isOwner) {
      return res.json({ success: true, data: order })
    }

    // For public tracking, return order tracking details without leaking customer's full address
    res.json({
      success: true,
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        timeline: order.timeline || [],
        tracking: order.tracking || null,
        createdAt: order.createdAt,
        items: (order.items || []).map((it) => ({
          name: it.name,
          color: it.color,
          size: it.size,
          qty: it.qty,
        })),
        customerCity: order.customer?.city,
        customerState: order.customer?.state,
      },
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/orders - Place a new COD order (Online payments strictly go through /api/payment/verify)
orderRouter.post('/', orderRateLimiter, (req, res) => {
  try {
    const { customer, items, paymentMethod, couponCode, notes } = req.body

    if (String(paymentMethod || 'COD').trim().toUpperCase() !== 'COD') {
      return res.status(400).json({
        success: false,
        message: 'Online payments must be completed and verified via Razorpay gateway',
      })
    }

    if (!customer || !customer.name || !customer.phone || (!customer.address && !customer.line1)) {
      return res.status(400).json({ success: false, message: 'Customer name, phone, and delivery address are required' })
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Order must contain at least 1 item' })
    }

    const cleanPhone = String(customer.phone).replace(/\D/g, '').slice(-10)
    if (cleanPhone.length !== 10) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number' })
    }

    const settings = db.getSettings()
    const coupons = db.getCoupons()
    const products = db.getProducts()

    // Authoritative server-side pricing computation (prevents price tampering on COD orders too)
    const pricing = computeOrderPricing(items, couponCode, settings, coupons, products)
    const codFee = Number(settings.codFee ?? 49)
    const total = pricing.total + codFee

    // Generate Order ID
    const randomSuffix = Math.floor(1000 + Math.random() * 9000)
    const orderId = `RS-ORD-${randomSuffix}`
    const cleanEmail = customer.email ? String(customer.email).trim().toLowerCase().slice(0, 120) : ''
    const streetLine1 = sanitizeString(String(customer.line1 || customer.address || '')).slice(0, 200)
    const streetLine2 = sanitizeString(String(customer.line2 || '')).slice(0, 150)
    const combinedAddress = [streetLine1, streetLine2].filter(Boolean).join(', ')
    const customerObj = {
      name: sanitizeString(String(customer.name)).slice(0, 120),
      phone: cleanPhone,
      email: cleanEmail,
      address: combinedAddress,
      line1: streetLine1,
      line2: streetLine2,
      city: sanitizeString(String(customer.city || 'Chapra')).slice(0, 80),
      state: sanitizeString(String(customer.state || 'Bihar')).slice(0, 80),
      pincode: String(customer.pincode || '').replace(/\D/g, '').slice(0, 6),
      type: sanitizeString(String(customer.type || 'Home')).slice(0, 20),
    }

    const newOrder = {
      id: orderId,
      orderNumber: String(randomSuffix),
      createdAt: new Date().toISOString(),
      placedAt: Date.now(),
      email: cleanEmail,
      customer: customerObj,
      address: customerObj,
      items: pricing.resolvedItems,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      coupon: pricing.appliedCoupon,
      shippingFee: pricing.shippingFee,
      shipping: pricing.shippingFee,
      codFee,
      tax: pricing.tax,
      total,
      payment: 'cod',
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      status: 'Placed',
      notes: sanitizeString(String(notes || '')).slice(0, 500),
      timeline: [
        { title: 'Order Placed', time: new Date().toISOString(), desc: 'Order confirmed and registered in production system.' },
      ],
    }

    // Save atomically without overwriting concurrent orders
    db.upsertOrder(newOrder)

    // Deduct stock in products if found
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

    // Trigger confirmation and alert email asynchronously
    sendOrderConfirmationEmail(newOrder).catch((err) => {
      console.warn('[Mailer] Order notification failed:', err.message)
    })

    // Trigger WhatsApp notification asynchronously
    sendOrderWhatsAppNotification(newOrder).catch((err) => {
      console.warn('[WhatsApp] Order notification failed:', err.message)
    })

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: newOrder,
    })
  } catch (err) {
    if (err instanceof PricingValidationError) {
      return res.status(err.statusCode).json({ success: false, message: err.message })
    }
    res.status(500).json({ success: false, message: err.message })
  }
})

// PATCH /api/orders/:id/status - Update order status & optional courier tracking (Admin only)
orderRouter.patch('/:id/status', requireAdmin, (req, res) => {
  try {
    const orders = db.getOrders()
    const { id } = req.params
    const { status, note, courier, trackingNumber, expectedDelivery } = req.body

    const index = orders.findIndex((o) => o.id === id || o.orderNumber === id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Order not found' })
    }

    const order = orders[index]
    if (status) order.status = status
    if (courier !== undefined) order.courier = sanitizeString(courier)
    if (trackingNumber !== undefined) order.trackingNumber = sanitizeString(trackingNumber)
    if (expectedDelivery !== undefined) order.expectedDelivery = sanitizeString(expectedDelivery)
    if (!order.timeline) order.timeline = []

    if (status) {
      order.timeline.push({
        title: `Status: ${status}`,
        time: new Date().toISOString(),
        desc: note || `Order updated to ${status} by Rishikar Sports dispatch team.`,
      })
    }

    if (status === 'Delivered') {
      order.paymentStatus = 'Paid'
    }

    db.upsertOrder(order)

    // Trigger WhatsApp status/tracking update asynchronously
    sendOrderStatusWhatsApp(order).catch((err) => {
      console.warn('[WhatsApp] Status update failed:', err.message)
    })

    res.json({ success: true, message: 'Order status updated', data: order })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})
