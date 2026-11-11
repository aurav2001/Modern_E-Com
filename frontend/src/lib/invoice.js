import { formatPrice, formatPaymentLabel, normalizeOrder, escHtml } from './utils'
import { getSettings } from './db'

export function openOrderInvoice(rawOrder, storeSettings) {
  if (!rawOrder) return false
  const order = normalizeOrder(rawOrder)
  const s = storeSettings || getSettings()

  const invNo = `INV-${order.orderNumber || String(order.id || '').replace(/^RS-ORD-/i, '') || '0000'}`
  const placedDate = new Date(order.placedAt || order.createdAt || Date.now())
  const dateStr = placedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  const timeStr = placedDate.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

  const itemsSubtotal = order.subtotal !== undefined
    ? Number(order.subtotal)
    : order.items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0)
  const discount = Number(order.discount || 0)
  const shipping = Number(order.shipping ?? order.shippingFee ?? 0)
  const codFee = Number(order.codFee || 0)
  const grandTotal = order.total !== undefined
    ? Number(order.total)
    : Math.max(0, itemsSubtotal - discount) + shipping + codFee
  const inclusiveGst = order.tax !== undefined ? Number(order.tax) : Math.round(Math.max(0, itemsSubtotal - discount) * 0.05)

  const addr = order.address || {}
  const street = [addr.line1, addr.line2].filter(Boolean).join(', ')
  const cityState = [addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ` - ${addr.pincode}` : '')
  const isPaid = String(order.paymentStatus || '').toLowerCase() === 'paid' || String(order.status || '').toLowerCase() === 'delivered'
  const logoSrc = typeof window !== 'undefined' && window.location?.origin ? `${window.location.origin}/logo.png` : '/logo.png'
  const payId = order.paymentDetails?.razorpay_payment_id
  const rzpOrdId = order.paymentDetails?.razorpay_order_id

  const itemRows = order.items
    .map((it, idx) => {
      const specs = [it.color, it.size?.replace('UK-', 'UK '), it.fabric].filter(Boolean).join(' · ')
      const customNote = it.customDetails?.teamName
        ? `<div class="sub">Team: ${escHtml(it.customDetails.teamName)}${it.customDetails.rosterSummary ? ` · ${escHtml(it.customDetails.rosterSummary)}` : ''}</div>`
        : ''
      const qty = Number(it.qty) || 1
      const unitPrice = it.price !== undefined ? formatPrice(it.price) : '—'
      const lineTotal = it.price !== undefined ? formatPrice(Number(it.price) * qty) : '—'
      return `
        <tr>
          <td class="num">${idx + 1}</td>
          <td>
            <div class="iname">${escHtml(it.name)}</div>
            ${specs ? `<div class="sub">${escHtml(specs)}</div>` : ''}
            ${customNote}
          </td>
          <td class="num">${qty}</td>
          <td class="num">${unitPrice}</td>
          <td class="num"><b>${lineTotal}</b></td>
        </tr>
      `
    })
    .join('')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escHtml(invNo)} - Rishikar Sports</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #f1f5f9; padding: 24px; }
    .bar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn { padding: 9px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; font-size: 13px; cursor: pointer; }
    .btn-primary { background: #0e2140; color: #fff; border-color: #0e2140; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 36px; box-shadow: 0 4px 20px rgba(15,23,42,0.06); }
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #0e2140; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { display: flex; gap: 14px; align-items: center; }
    .brand img { width: 52px; height: 52px; object-fit: contain; border-radius: 10px; border: 1px solid #e2e8f0; padding: 4px; }
    .brand h1 { margin: 0; font-size: 21px; letter-spacing: 0.5px; color: #0e2140; }
    .brand p { margin: 3px 0 0; font-size: 12px; color: #475569; line-height: 1.45; max-width: 340px; }
    .inv-meta { text-align: right; font-size: 13px; line-height: 1.65; }
    .inv-title { font-size: 18px; font-weight: 800; color: #f5821f; letter-spacing: 0.8px; text-transform: uppercase; margin-bottom: 4px; }
    .pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .pill-paid { background: #dcfce7; color: #166534; }
    .pill-pend { background: #fef3c7; color: #92400e; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 24px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 13px; line-height: 1.6; }
    .card h3 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
    th { background: #0e2140; color: #fff; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; vertical-align: top; }
    th.num, td.num { text-align: right; white-space: nowrap; }
    th:first-child, td:first-child { text-align: center; width: 42px; }
    .iname { font-weight: 700; color: #0f172a; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .totals-wrap { display: flex; justify-content: flex-end; }
    .totals { width: 320px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; background: #fafafa; font-size: 13px; }
    .trow { display: flex; justify-content: space-between; padding: 5px 0; color: #334155; }
    .trow.disc { color: #16a34a; font-weight: 600; }
    .trow.grand { border-top: 2px solid #cbd5e1; margin-top: 8px; padding-top: 10px; font-size: 16px; font-weight: 800; color: #0e2140; }
    .tax-note { font-size: 11px; color: #64748b; margin-top: 6px; text-align: right; }
    .foot { margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #64748b; gap: 12px; flex-wrap: wrap; }
    code { font-family: Consolas, monospace; background: #e2e8f0; padding: 1px 5px; border-radius: 4px; font-size: 11px; }
    @media print {
      body { background: #fff; padding: 0; }
      .no-print { display: none !important; }
      .sheet { border: none; box-shadow: none; padding: 16px; max-width: 100%; }
    }
    @media (max-width: 600px) {
      .head, .grid { flex-direction: column; grid-template-columns: 1fr; }
      .inv-meta { text-align: left; }
    }
  </style>
</head>
<body>
  <div class="bar no-print">
    <button class="btn" onclick="window.close()">Close</button>
    <button class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div class="brand">
        <img src="${escHtml(logoSrc)}" alt="Rishikar Sports" onerror="this.style.display='none'" />
        <div>
          <h1>${escHtml(s.storeName || 'RISHIKAR SPORTS')}</h1>
          <p>
            ${escHtml(s.address || 'Chapra, Saran, Bihar 841301')}<br />
            Phone: +91 ${escHtml(s.phone || '6299094402')} · Email: ${escHtml(s.email || 'rishikarsports@gmail.com')}<br />
            Web: rishikarsports.com
          </p>
        </div>
      </div>
      <div class="inv-meta">
        <div class="inv-title">Tax Invoice / Receipt</div>
        <div><b>Invoice #:</b> ${escHtml(invNo)}</div>
        <div><b>Order ID:</b> #${escHtml(order.id)}</div>
        <div><b>Date:</b> ${escHtml(dateStr)}, ${escHtml(timeStr)}</div>
        <div style="margin-top:4px;">
          <span class="pill ${isPaid ? 'pill-paid' : 'pill-pend'}">${isPaid ? 'Paid' : escHtml(order.paymentStatus || 'Pending')}</span>
        </div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h3>Billed &amp; Delivered To</h3>
        <div><b>${escHtml(addr.name || 'Customer')}</b></div>
        ${street ? `<div>${escHtml(street)}</div>` : ''}
        ${cityState ? `<div>${escHtml(cityState)}</div>` : ''}
        ${addr.phone ? `<div>Phone: ${escHtml(addr.phone)}</div>` : ''}
        ${order.email ? `<div>Email: ${escHtml(order.email)}</div>` : ''}
      </div>
      <div class="card">
        <h3>Payment &amp; Fulfillment</h3>
        <div><b>Payment Mode:</b> ${escHtml(formatPaymentLabel(order))}</div>
        <div><b>Order Status:</b> ${escHtml(order.status || 'Placed')}</div>
        ${payId ? `<div><b>Transaction ID:</b> <code>${escHtml(payId)}</code></div>` : ''}
        ${rzpOrdId ? `<div><b>Gateway Order:</b> <code>${escHtml(rzpOrdId)}</code></div>` : ''}
        ${order.courier ? `<div><b>Courier:</b> ${escHtml(order.courier)}${order.trackingNumber ? ` (AWB: ${escHtml(order.trackingNumber)})` : ''}</div>` : ''}
        ${order.expectedDelivery ? `<div><b>Expected Delivery:</b> ${escHtml(order.expectedDelivery)}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Product &amp; Specifications</th>
          <th class="num">Qty</th>
          <th class="num">Unit Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div class="totals-wrap">
      <div class="totals">
        <div class="trow"><span>Items Subtotal</span><span>${formatPrice(itemsSubtotal)}</span></div>
        ${discount > 0 ? `<div class="trow disc"><span>Discount${order.coupon ? ` (${escHtml(order.coupon)})` : ''}</span><span>−${formatPrice(discount)}</span></div>` : ''}
        <div class="trow"><span>Shipping Charges</span><span>${shipping > 0 ? formatPrice(shipping) : 'Free'}</span></div>
        ${codFee > 0 ? `<div class="trow"><span>COD Handling Fee</span><span>${formatPrice(codFee)}</span></div>` : ''}
        <div class="trow grand"><span>Grand Total</span><span>${formatPrice(grandTotal)}</span></div>
        <div class="tax-note">Inclusive of applicable GST (Est. 5% apparel GST: ${formatPrice(inclusiveGst)})</div>
      </div>
    </div>

    ${order.notes ? `<div class="card" style="margin-top:18px;"><h3>Order Notes</h3><div>${escHtml(order.notes)}</div></div>` : ''}

    <div class="foot">
      <div>Thank you for choosing <b>Rishikar Sports</b> — Quality You Trust, Performance You Deserve.</div>
      <div>This is a computer-generated invoice.</div>
    </div>
  </div>
</body>
</html>`

  const w = window.open('', '_blank')
  if (!w) return false
  w.document.open()
  w.document.write(html)
  w.document.close()
  w.focus()
  return true
}

