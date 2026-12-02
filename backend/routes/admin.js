import { Router } from 'express'
import { db } from '../db.js'
import { requireAdmin, generateToken, isAdminRequest } from '../middleware/auth.js'
import { authRateLimiter } from '../middleware/security.js'
import { sendWhatsAppMessage } from '../utils/whatsapp.js'

export const adminRouter = Router()

// POST /api/admin/login - Verify PIN & return cryptographically signed JWT
adminRouter.post('/login', authRateLimiter, (req, res) => {
  try {
    const { pin } = req.body
    const settings = db.getSettings()

    if (pin && String(pin).trim() === String(settings.adminPin).trim()) {
      const token = generateToken({ role: 'admin', name: 'Store Admin' }, '7d')
      return res.json({
        success: true,
        message: 'Admin access granted',
        token,
        adminToken: token,
      })
    }
    res.status(401).json({ success: false, message: 'Invalid Admin PIN' })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/admin/stats - Analytics & Dashboard stats (Admin only)
adminRouter.get('/stats', requireAdmin, (req, res) => {
  try {
    const orders = db.getOrders()
    const products = db.getProducts()
    const enquiries = db.getEnquiries()
    const users = db.getUsers()

    const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0)
    const paidRevenue = orders
      .filter((o) => o.paymentStatus === 'Paid' || o.status === 'Delivered')
      .reduce((sum, o) => sum + (o.total || 0), 0)

    const pendingOrders = orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length
    const lowStockProducts = products.filter((p) => p.stock !== undefined && p.stock < 15)

    // Category distribution
    const categoryCounts = {}
    products.forEach((p) => {
      ;(p.categories || []).forEach((c) => {
        categoryCounts[c] = (categoryCounts[c] || 0) + 1
      })
    })

    res.json({
      success: true,
      data: {
        totalRevenue,
        paidRevenue,
        totalOrders: orders.length,
        pendingOrders,
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
        totalEnquiries: enquiries.length,
        totalCustomers: users.length,
        categoryCounts,
        recentOrders: orders.slice(0, 5),
        recentEnquiries: enquiries.slice(0, 5),
      },
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/admin/settings - Read store public settings (strictly hides adminPin unless verified admin)
adminRouter.get('/settings', (req, res) => {
  try {
    const settings = { ...db.getSettings() }

    // Check if requester is verified admin
    const isAdmin = isAdminRequest(req)

    // Hide admin PIN & WhatsApp API secrets for non-admin viewers
    if (!isAdmin) {
      delete settings.adminPin
      delete settings.whatsapp
    }

    res.json({ success: true, data: settings })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PUT /api/admin/settings - Update settings (Admin only)
adminRouter.put('/settings', requireAdmin, (req, res) => {
  try {
    const current = db.getSettings()
    const updated = { ...current, ...req.body }
    db.saveSettings(updated)
    res.json({ success: true, message: 'Settings saved', data: updated })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/admin/users - Read all registered users (Admin only, passwords stripped)
adminRouter.get('/users', requireAdmin, (req, res) => {
  try {
    const rawUsers = db.getUsers()
    const users = (Array.isArray(rawUsers) ? rawUsers : []).map((u) => {
      const { password, ...safeUser } = u
      return safeUser
    })
    res.json({
      success: true,
      count: users.length,
      data: users,
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// DELETE /api/admin/users/:email - Remove user account (Admin only)
adminRouter.delete('/users/:email', requireAdmin, (req, res) => {
  try {
    const { email } = req.params
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' })
    const cleanEmail = decodeURIComponent(email).toLowerCase().trim()
    const rawUsers = db.getUsers()
    const filtered = (Array.isArray(rawUsers) ? rawUsers : []).filter(
      (u) => (u.email || '').toLowerCase().trim() !== cleanEmail
    )
    db.saveUsers(filtered)
    res.json({ success: true, message: `Customer ${cleanEmail} removed successfully` })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/admin/whatsapp/test - Send a test WhatsApp message using current or submitted config
adminRouter.post('/whatsapp/test', requireAdmin, async (req, res) => {
  try {
    const {
      phone,
      message,
      provider,
      greenApiUrl,
      greenIdInstance,
      greenApiToken,
      callmebotApiKey,
      metaPhoneNumberId,
      metaToken,
      webhookUrl,
      adminPhone,
    } = req.body || {}
    const target = phone || adminPhone
    if (!target) {
      return res.status(400).json({ success: false, message: 'Test phone number is required' })
    }
    const text =
      message ||
      '*RISHIKAR SPORTS*\n_Test Notification_\n────────────────────\nAapka WhatsApp integration bilkul sahi kaam kar raha hai!'
    const result = await sendWhatsAppMessage(target, text, {
      forceTest: true,
      provider,
      greenApiUrl,
      greenIdInstance,
      greenApiToken,
      callmebotApiKey,
      metaPhoneNumberId,
      metaToken,
      webhookUrl,
      adminPhone: target,
      event: 'admin_test',
    })

    if (result?.success) {
      return res.json({ success: true, message: `Test WhatsApp message sent via ${result.provider}!`, data: result })
    }
    return res.status(400).json({
      success: false,
      message: result?.error || result?.reason || 'WhatsApp test message failed',
      data: result,
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

