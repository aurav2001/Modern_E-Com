import { db } from '../db.js'

/**
 * Normalize Indian / international mobile numbers to digits with country code (default 91)
 */
export function normalizeWhatsAppPhone(rawPhone) {
  if (!rawPhone) return ''
  let digits = String(rawPhone).replace(/\D/g, '')
  if (digits.length === 10) {
    digits = '91' + digits
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = '91' + digits.slice(1)
  }
  return digits
}

/**
 * Read active WhatsApp configuration from Admin Settings with .env fallback
 */
export function getWhatsAppConfig() {
  const settings = db.getSettings() || {}
  const wa = settings.whatsapp || {}

  const provider = wa.provider || process.env.WHATSAPP_PROVIDER || 'callmebot'
  const enabled =
    wa.enabled !== undefined
      ? Boolean(wa.enabled)
      : process.env.WHATSAPP_ENABLED === 'true'

  return {
    enabled,
    provider, // 'greenapi' | 'callmebot' | 'meta' | 'webhook'
    adminPhone: normalizeWhatsAppPhone(wa.adminPhone || process.env.WHATSAPP_ADMIN_PHONE || settings.phoneIntl || settings.phone || ''),
    greenApiUrl: (wa.greenApiUrl || process.env.GREEN_API_URL || 'https://api.green-api.com').replace(/\/+$/, ''),
    greenIdInstance: (wa.greenIdInstance || process.env.GREEN_ID_INSTANCE || '').trim(),
    greenApiToken: (wa.greenApiToken || process.env.GREEN_API_TOKEN || '').trim(),
    callmebotApiKey: (wa.callmebotApiKey || process.env.CALLMEBOT_API_KEY || '').trim(),
    metaPhoneNumberId: (wa.metaPhoneNumberId || process.env.META_WA_PHONE_NUMBER_ID || '').trim(),
    metaToken: (wa.metaToken || process.env.META_WA_ACCESS_TOKEN || '').trim(),
    webhookUrl: (wa.webhookUrl || process.env.WHATSAPP_WEBHOOK_URL || '').trim(),
    webhookSecret: (wa.webhookSecret || process.env.WHATSAPP_WEBHOOK_SECRET || '').trim(),
    notifyOnOrder: wa.notifyOnOrder !== undefined ? Boolean(wa.notifyOnOrder) : true,
    notifyOnStatus: wa.notifyOnStatus !== undefined ? Boolean(wa.notifyOnStatus) : true,
    notifyOnEnquiry: wa.notifyOnEnquiry !== undefined ? Boolean(wa.notifyOnEnquiry) : true,
  }
}

/**
 * Send a WhatsApp message using the configured provider
 * - 'callmebot': Free testing API (sends to registered CallMeBot phone, ideal for admin alerts & testing)
 * - 'meta': Official Meta WhatsApp Cloud API (sends directly to any customer phone)
 * - 'webhook': Generic JSON webhook (works with AiSensy, Interakt, WATI, n8n, Make, etc.)
 */
export async function sendWhatsAppMessage(toPhone, text, meta = {}) {
  const cfg = getWhatsAppConfig()
  if (!cfg.enabled && !meta.forceTest) {
    return { skipped: true, reason: 'WhatsApp automation disabled' }
  }

  const targetPhone = normalizeWhatsAppPhone(toPhone)
  if (!targetPhone || targetPhone.length < 10) {
    return { skipped: true, reason: 'Invalid target phone number' }
  }

  const provider = meta.provider || cfg.provider

  try {
    if (provider === 'greenapi') {
      const apiUrl = (meta.greenApiUrl || cfg.greenApiUrl || 'https://api.green-api.com').replace(/\/+$/, '')
      const idInstance = (meta.greenIdInstance ?? cfg.greenIdInstance).trim()
      const apiToken = (meta.greenApiToken ?? cfg.greenApiToken).trim()
      if (!idInstance || !apiToken) {
        return { skipped: true, reason: 'Green-API idInstance or apiTokenInstance missing' }
      }
      const endpoint = `${apiUrl}/waInstance${encodeURIComponent(idInstance)}/sendMessage/${encodeURIComponent(apiToken)}`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: `${targetPhone}@c.us`,
          message: text,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.message || `Green-API HTTP ${res.status}`)
      }
      console.log(`✅ [WhatsApp:GreenAPI] Sent to +${targetPhone}`)
      return { success: true, provider: 'greenapi', to: targetPhone, response: data }
    }

    if (provider === 'callmebot') {
      const apiKey = (meta.callmebotApiKey ?? cfg.callmebotApiKey).trim()
      // CallMeBot only delivers to the phone registered with the API key (admin/test number)
      const destPhone = normalizeWhatsAppPhone(meta.adminPhone || cfg.adminPhone || targetPhone)
      if (!apiKey || !destPhone) {
        return { skipped: true, reason: 'CallMeBot API Key or Admin Phone missing' }
      }
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + destPhone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`
      const res = await fetch(url, { method: 'GET' })
      const body = await res.text()
      if (!res.ok) {
        throw new Error(`CallMeBot HTTP ${res.status}: ${body.slice(0, 120)}`)
      }
      console.log(`✅ [WhatsApp:CallMeBot] Sent to +${destPhone}`)
      return { success: true, provider: 'callmebot', to: destPhone, response: body.slice(0, 200) }
    }

    if (provider === 'meta') {
      const phoneNumberId = (meta.metaPhoneNumberId ?? cfg.metaPhoneNumberId).trim()
      const token = (meta.metaToken ?? cfg.metaToken).trim()
      if (!phoneNumberId || !token) {
        return { skipped: true, reason: 'Meta Phone Number ID or Access Token missing' }
      }
      const endpoint = `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneNumberId)}/messages`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: targetPhone,
          type: 'text',
          text: { preview_url: true, body: text },
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error?.message || `Meta API HTTP ${res.status}`)
      }
      console.log(`✅ [WhatsApp:Meta] Sent to +${targetPhone}`)
      return { success: true, provider: 'meta', to: targetPhone, response: data }
    }

    if (provider === 'webhook') {
      const webhookUrl = (meta.webhookUrl ?? cfg.webhookUrl).trim()
      if (!webhookUrl) {
        return { skipped: true, reason: 'Webhook URL missing' }
      }
      const headers = { 'Content-Type': 'application/json' }
      if (cfg.webhookSecret) {
        headers['x-webhook-secret'] = cfg.webhookSecret
      }
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event: meta.event || 'notification',
          phone: targetPhone,
          countryCode: '91',
          message: text,
          orderId: meta.orderId || undefined,
          status: meta.status || undefined,
          customerName: meta.customerName || undefined,
          timestamp: new Date().toISOString(),
        }),
      })
      const body = await res.text()
      if (!res.ok) {
        throw new Error(`Webhook HTTP ${res.status}: ${body.slice(0, 120)}`)
      }
      console.log(`✅ [WhatsApp:Webhook] Triggered for +${targetPhone}`)
      return { success: true, provider: 'webhook', to: targetPhone, response: body.slice(0, 200) }
    }

    return { skipped: true, reason: `Unknown provider: ${provider}` }
  } catch (err) {
    console.warn(`⚠️ [WhatsApp:${provider}] Failed:`, err.message)
    return { success: false, provider, error: err.message }
  }
}

/**
 * Format order confirmation message for customer & admin
 */
export function buildOrderPlacedMessage(order, { forAdmin = false } = {}) {
  const cust = order.customer || order.address || {}
  const name = cust.name || 'Customer'
  const itemsList = (order.items || [])
    .slice(0, 5)
    .map((it) => `  • ${it.name}${it.size ? ` (${it.size})` : ''} × ${it.qty} — ₹${Number(it.price || 0) * (it.qty || 1)}`)
    .join('\n')
  const more = (order.items || []).length > 5 ? `\n  _+ ${order.items.length - 5} more item(s)_` : ''

  if (forAdmin) {
    return [
      `*RISHIKAR SPORTS • NEW ORDER*`,
      `_Order #${order.id}_`,
      `────────────────────`,
      `▸ *Customer:* ${name}`,
      `▸ *Phone:* ${cust.phone || 'N/A'}`,
      `▸ *Location:* ${[cust.city, cust.state].filter(Boolean).join(', ') || 'N/A'}`,
      `▸ *Total:* ₹${order.total} (${order.paymentMethod || 'COD'} • ${order.paymentStatus || 'Pending'})`,
      ``,
      `*Items*`,
      `${itemsList}${more}`,
    ].join('\n')
  }

  return [
    `*RISHIKAR SPORTS*`,
    `_Order Confirmed • #${order.id}_`,
    `────────────────────`,
    `Hi *${name}*,`,
    ``,
    `Thank you for your order! We have received it and started processing.`,
    `▸ *Total:* ₹${order.total} (${order.paymentMethod || 'COD'})`,
    `▸ *Status:* ${order.status || 'Placed'}`,
    ...(order.expectedDelivery ? [`▸ *Est. Delivery:* ${order.expectedDelivery}`] : []),
    ``,
    `*Order Summary*`,
    `${itemsList}${more}`,
    ``,
    `────────────────────`,
    `Track Order → https://rishikarsports.com/track`,
    `Support: +91 6299094402`,
  ].join('\n')
}

/**
 * Format order status update message for customer
 */
export function buildOrderStatusMessage(order) {
  const cust = order.customer || order.address || {}
  const name = cust.name || 'Customer'
  const status = order.status || 'Updated'

  const lines = [
    `*RISHIKAR SPORTS*`,
    `_Order Update • #${order.id}_`,
    `────────────────────`,
    `Hi *${name}*,`,
    ``,
    `Your order status has been updated:`,
    `▸ *Status:* ${status}`,
  ]

  if (order.courier || order.trackingNumber) {
    lines.push(``, `*Courier & Tracking*`)
    if (order.courier) lines.push(`▸ *Partner:* ${order.courier}`)
    if (order.trackingNumber) lines.push(`▸ *AWB #:* *${order.trackingNumber}*`)
  }
  if (order.expectedDelivery && status !== 'Delivered' && status !== 'Cancelled') {
    lines.push(`▸ *Est. Delivery:* ${order.expectedDelivery}`)
  }

  lines.push(
    ``,
    `────────────────────`,
    `Track Live → https://rishikarsports.com/track`,
    `_Thank you for choosing Rishikar Sports!_`
  )
  return lines.join('\n')
}

/**
 * Send WhatsApp notifications when a new order is placed
 */
export async function sendOrderWhatsAppNotification(order) {
  const cfg = getWhatsAppConfig()
  if (!cfg.enabled || !cfg.notifyOnOrder) return

  const custPhone = order?.customer?.phone || order?.address?.phone
  const tasks = []

  // For CallMeBot (free testing), avoid duplicate messages if customer == admin, send rich admin+customer summary
  if (cfg.provider === 'callmebot') {
    if (cfg.adminPhone) {
      tasks.push(
        sendWhatsAppMessage(cfg.adminPhone, buildOrderPlacedMessage(order, { forAdmin: true }), {
          event: 'order_placed_admin',
          orderId: order.id,
        })
      )
    }
  } else {
    if (custPhone) {
      tasks.push(
        sendWhatsAppMessage(custPhone, buildOrderPlacedMessage(order), {
          event: 'order_placed',
          orderId: order.id,
          customerName: order?.customer?.name,
        })
      )
    }
    if (cfg.adminPhone) {
      tasks.push(
        sendWhatsAppMessage(cfg.adminPhone, buildOrderPlacedMessage(order, { forAdmin: true }), {
          event: 'order_placed_admin',
          orderId: order.id,
        })
      )
    }
  }

  await Promise.allSettled(tasks)
}

/**
 * Send WhatsApp notification when order status or tracking changes
 */
export async function sendOrderStatusWhatsApp(order) {
  const cfg = getWhatsAppConfig()
  if (!cfg.enabled || !cfg.notifyOnStatus) return

  const custPhone = order?.customer?.phone || order?.address?.phone
  if (!custPhone && cfg.provider !== 'callmebot') return

  const target = cfg.provider === 'callmebot' ? cfg.adminPhone : custPhone
  if (!target) return

  const msg = buildOrderStatusMessage(order)
  await sendWhatsAppMessage(target, msg, {
    event: 'order_status_updated',
    orderId: order.id,
    status: order.status,
    customerName: order?.customer?.name,
  })
}

/**
 * Send WhatsApp notification on bulk/custom enquiry
 */
export async function sendEnquiryWhatsAppNotification(enquiry) {
  const cfg = getWhatsAppConfig()
  if (!cfg.enabled || !cfg.notifyOnEnquiry) return

  const tasks = []
  if (cfg.adminPhone) {
    const adminMsg =
      `📩 *NEW BULK ENQUIRY (${enquiry.id})*\n` +
      `Name: ${enquiry.name}\n` +
      `Phone: ${enquiry.phone}\n` +
      `Sport: ${enquiry.sport || 'Cricket'} · Qty: ${enquiry.qty || enquiry.quantity || 11}\n` +
      (enquiry.notes ? `Notes: ${enquiry.notes}` : '')
    tasks.push(
      sendWhatsAppMessage(cfg.adminPhone, adminMsg, {
        event: 'enquiry_admin',
        customerName: enquiry.name,
      })
    )
  }

  if (cfg.provider !== 'callmebot' && enquiry.phone) {
    const custMsg =
      `Hi ${enquiry.name}, 🙏\n\n` +
      `We received your bulk kit enquiry (*${enquiry.id}*) at *Rishikar Sports*.\n` +
      `Our design & production team will contact you shortly with a custom quote!\n\n` +
      `Call/WhatsApp: +91 6299094402`
    tasks.push(
      sendWhatsAppMessage(enquiry.phone, custMsg, {
        event: 'enquiry_customer',
        customerName: enquiry.name,
      })
    )
  }

  await Promise.allSettled(tasks)
}
