import { useEffect, useMemo, useState, useRef } from 'react'
import { Link, NavLink, useParams, useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import * as db from '../lib/db'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { formatPrice, cx, formatPaymentLabel, normalizeOrder, escHtml } from '../lib/utils'
import { openOrderInvoice } from '../lib/invoice'
import { Modal } from '../components/Shared'
import {
  Grid, Package, User, Mail, Lock, LogOut, Plus, Trash, Search, X, ArrowRight,
  Scissors, Truck, Check, Shield, Download, Upload, Printer,
} from '../components/Icons'

const STAGES = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled']
const ENQ_STATUS = ['New', 'Contacted', 'Quoted', 'Won', 'Closed']
const CATS = db.getCategories().cats
const fmtDate = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })
const fmtTime = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function toWaPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  return digits.length === 10 ? `91${digits}` : digits
}

function buildOrderWhatsAppUrl(o) {
  const phone = toWaPhone(o?.address?.phone || o?.customer?.phone || o?.phone)
  if (!phone) return null
  const name = o?.address?.name || o?.customer?.name || 'Customer'
  const status = o?.status || 'Placed'
  const itemsText = (o?.items || [])
    .slice(0, 5)
    .map((it) => `  • ${it.name}${it.size ? ` (${it.size})` : ''} × ${it.qty} — ₹${Number(it.price || 0) * (it.qty || 1)}`)
    .join('\n')
  const more = (o?.items || []).length > 5 ? `\n  _+ ${o.items.length - 5} more item(s)_` : ''

  const lines = [
    `*RISHIKAR SPORTS*`,
    `_Order Update • #${o.id}_`,
    `────────────────────`,
    `Hi *${name}*,`,
    ``,
    `Here is the latest update on your order:`,
    `▸ *Status:* ${status}`,
    `▸ *Total:* ₹${o.total} (${formatPaymentLabel(o)} • ${o.paymentStatus || 'Pending'})`,
  ]

  if (o.expectedDelivery && status !== 'Delivered' && status !== 'Cancelled') {
    lines.push(`▸ *Est. Delivery:* ${o.expectedDelivery}`)
  }

  if (itemsText) {
    lines.push(``, `*Order Summary*`, `${itemsText}${more}`)
  }

  if (o.courier || o.trackingNumber) {
    lines.push(``, `*Courier & Tracking*`)
    if (o.courier) lines.push(`▸ *Partner:* ${o.courier}`)
    if (o.trackingNumber) lines.push(`▸ *AWB #:* *${o.trackingNumber}*`)
  }

  lines.push(
    ``,
    `────────────────────`,
    `Track Order → https://rishikarsports.com/track`,
    `Support: +91 6299094402`,
    `_Thank you for shopping with Rishikar Sports!_`
  )

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`
}

// re-render whenever the local db changes
function useDb() {
  const [, bump] = useState(0)
  useEffect(() => db.subscribe(() => bump((n) => n + 1)), [])
}

async function syncOrdersFromServer() {
  const res = await api.getOrders()
  if (res?.success && Array.isArray(res.data)) {
    const local = db.getOrders()
    const merged = new Map()
    local.forEach((o) => merged.set(o.id, normalizeOrder(o)))
    res.data.forEach((srv) => {
      const n = normalizeOrder(srv)
      const prev = merged.get(n.id) || {}
      merged.set(n.id, { ...prev, ...n })
    })
    const sorted = Array.from(merged.values()).sort((a, b) => (b.placedAt || 0) - (a.placedAt || 0))
    db.saveOrders(sorted)
    return sorted
  }
  return db.getOrders()
}

export default function Admin() {
  const { tab = 'dashboard' } = useParams()
  const [authed, setAuthed] = useState(db.isAdmin())
  const mainRef = useRef(null)
  useDb()
  useEffect(() => { document.title = 'Admin – Rishikar Sports'; return () => { document.title = 'Rishikar Sports – Quality You Trust, Performance You Deserve' } }, [])
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTo({ top: 0, behavior: 'instant' })
  }, [tab])
  useEffect(() => {
    if (authed) {
      syncOrdersFromServer().catch(() => {})
      db.syncUsersFromServer().catch(() => {})
      db.syncEnquiriesFromServer().catch(() => {})
    }
  }, [authed])

  if (!authed) return <AdminLogin onDone={() => setAuthed(true)} />
  return (
    <div className="admin">
      <AdminNav onSignOut={() => setAuthed(false)} />
      <div className="admin__main" ref={mainRef}>
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'orders' && <Orders />}
        {tab === 'products' && <Products />}
        {tab === 'enquiries' && <Enquiries />}
        {tab === 'customers' && <Customers />}
        {tab === 'settings' && <Settings onSignOut={() => setAuthed(false)} />}
      </div>
    </div>
  )
}

function AdminLogin({ onDone }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const res = await db.signInAdmin(pin)
      if (res?.success) return onDone()
      setErr(res?.message || 'Invalid Admin PIN. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="admin-login">
      <form onSubmit={submit}>
        <span className="logo__mark" style={{ width: 56, height: 56, margin: '0 auto 14px' }}><img src="/logo.png" alt="" /></span>
        <h1>Admin panel</h1>
        <p className="muted">Rishikar Sports · enter your PIN to continue</p>
        {err && <div className="alert alert--error" style={{ marginTop: 14 }}>{err}</div>}
        <div className="field" style={{ marginTop: 16 }}>
          <label>PIN</label>
          <input className="input" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
        </div>
        <button className="btn btn--primary btn--lg btn--block" style={{ marginTop: 14 }} disabled={loading}>
          <Lock width={16} height={16} /> {loading ? 'Verifying…' : 'Log in'}
        </button>
        <Link to="/" className="btn btn--link" style={{ display: 'block', textAlign: 'center', marginTop: 12 }}>← Back to store</Link>
      </form>
    </div>
  )
}

function AdminNav({ onSignOut }) {
  const nav = useNavigate()
  const s = db.stats()
  const links = [
    ['', 'Dashboard', Grid],
    ['orders', 'Orders', Package, s.orders],
    ['products', 'Products', Scissors, s.products],
    ['enquiries', 'Enquiries', Mail, s.newEnquiries],
    ['customers', 'Customers', User, s.customers],
    ['settings', 'Settings', Shield],
  ]
  return (
    <aside className="admin__nav">
      <Link to="/admin" className="logo" style={{ marginBottom: 22 }}>
        <span className="logo__mark"><img src="/logo.png" alt="" /></span>
        <span className="logo__text"><b>RISHIKAR</b><span>ADMIN</span></span>
      </Link>
      {links.map(([slug, label, Icon, badge]) => (
        <NavLink key={label} to={`/admin${slug ? '/' + slug : ''}`} end={!slug}>
          <Icon /> {label}
          {badge > 0 && <em>{badge}</em>}
        </NavLink>
      ))}
      <div className="admin__nav-foot">
        <a href="/" target="_blank" rel="noreferrer"><ArrowRight /> View store</a>
        <button
          type="button"
          onClick={() => { db.signOutAdmin(); onSignOut?.(); nav('/admin') }}
          style={{
            marginTop: 6,
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'rgba(239,68,68,0.12)',
            color: '#fca5a5',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <LogOut width={16} height={16} /> Log out
        </button>
      </div>
    </aside>
  )
}

function Stat({ label, value, sub, tone }) {
  return (
    <div className={cx('astat', tone && `astat--${tone}`)}>
      <span>{label}</span>
      <b>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  )
}

function Dashboard() {
  const s = db.stats()
  const orders = db.getOrders()
  const max = Math.max(1, ...s.days.map((d) => d.value))
  return (
    <>
      <header className="admin__head">
        <div><h1>Dashboard</h1><p className="muted">Everything happening in your store right now.</p></div>
        <Link to="/admin/products" className="btn btn--primary btn--sm"><Plus width={15} height={15} /> Add product</Link>
      </header>

      <div className="astats">
        <Stat label="Revenue" value={formatPrice(s.revenue)} sub={`${s.items} items sold`} tone="orange" />
        <Stat label="Orders" value={s.orders} sub={`${s.pending} pending`} />
        <Stat label="Average order" value={formatPrice(s.aov)} sub="per order" />
        <Stat label="Enquiries" value={s.enquiries} sub={`${s.newEnquiries} new`} tone={s.newEnquiries ? 'alert' : undefined} />
        <Stat label="Products" value={s.products} sub={`${s.lowStock.length} low stock`} />
        <Stat label="Customers" value={s.customers} sub="registered" />
      </div>

      <div className="admin__grid">
        <section className="acard">
          <h3>Revenue · last 14 days</h3>
          {s.revenue === 0 ? (
            <p className="muted small" style={{ padding: '30px 0', textAlign: 'center' }}>No orders yet. Place a test order on the store to see it here.</p>
          ) : (
            <div className="achart">
              {s.days.map((d) => (
                <div className="achart__col" key={d.label} title={`${d.label}: ${formatPrice(d.value)}`}>
                  <i style={{ height: Math.max(3, Math.round((d.value / max) * 100)) + '%' }} />
                  <span>{d.short}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="acard">
          <h3>Top products</h3>
          {s.top.length === 0 ? <p className="muted small">No sales yet.</p> : (
            <ul className="alist">
              {s.top.map(({ product, qty }) => (
                <li key={product.slug}>
                  <img src={product.image} alt="" />
                  <div><b>{product.name}</b><span>{formatPrice(product.price)}</span></div>
                  <em>{qty} sold</em>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="acard">
        <h3>Recent orders <Link to="/admin/orders" className="btn btn--link small">View all</Link></h3>
        {orders.length === 0 ? <p className="muted small">No orders yet.</p> : (
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td><b>#{o.id}</b><br /><span className="muted small">{fmtDate(o.placedAt)}</span></td>
                    <td>{o.address?.name}<br /><span className="muted small">{o.address?.city}</span></td>
                    <td>{o.items.reduce((a, l) => a + l.qty, 0)}</td>
                    <td><b>{formatPrice(o.total)}</b></td>
                    <td>
                      {formatPaymentLabel(o)}
                      {o.paymentStatus === 'Paid' && (
                        <><br /><span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a' }}>✓ Paid</span></>
                      )}
                    </td>
                    <td><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {s.lowStock.length > 0 && (
        <section className="acard">
          <h3>Low stock ({s.lowStock.length})</h3>
          <ul className="alist">
            {s.lowStock.slice(0, 6).map((p) => (
              <li key={p.slug}>
                <img src={p.image} alt="" />
                <div><b>{p.name}</b><span>{p.categories[0]}</span></div>
                <em className={p.stock <= 20 ? 'danger' : ''}>{p.stock} left</em>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

const StatusPill = ({ status = 'Placed' }) => {
  const tone = status === 'Delivered' ? 'ok' : status === 'Cancelled' ? 'bad' : status === 'Placed' ? 'new' : 'warn'
  return <span className={cx('apill', `apill--${tone}`)}>{status}</span>
}

function Orders() {
  useDb()
  const { toast } = useStore()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('All')
  const [open, setOpen] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const orders = db.getOrders()
  const list = orders.filter((o) => {
    const okStatus = filter === 'All' || (o.status || 'Placed') === filter
    const hay = (o.id + (o.address?.name || '') + (o.address?.city || '') + (o.email || '') + (o.paymentDetails?.razorpay_payment_id || '') + o.items.map((l) => l.name).join(' ')).toLowerCase()
    return okStatus && (!q || hay.includes(q.toLowerCase()))
  })
  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const updated = await syncOrdersFromServer()
      toast(`Synced ${updated.length} orders from server`)
    } catch (err) {
      toast('Could not sync orders: ' + err.message, { tone: 'error' })
    } finally {
      setRefreshing(false)
    }
  }
  return (
    <>
      <header className="admin__head">
        <div><h1>Orders</h1><p className="muted">{orders.length} total · {orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length} still to fulfil</p></div>
        <button className="btn btn--outline btn--sm" onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? 'Syncing…' : '↻ Sync Server Orders'}
        </button>
      </header>

      <div className="atools">
        <div className="asearch"><Search /><input placeholder="Search order, customer, city, payment ID…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="tabs">
          {['All', ...STAGES].map((s) => <button key={s} className={cx('tab', filter === s && 'active')} onClick={() => setFilter(s)}>{s}</button>)}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="acard"><p className="muted small" style={{ padding: '24px 0', textAlign: 'center' }}>No orders match this filter.</p></div>
      ) : (
        <div className="acard" style={{ padding: 0 }}>
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id}>
                    <td><b>#{o.id}</b><br /><span className="muted small">{fmtDate(o.placedAt)}</span></td>
                    <td>{o.address?.name}<br /><span className="muted small">{o.address?.phone} · {o.address?.city}</span></td>
                    <td>{o.items.reduce((a, l) => a + l.qty, 0)}</td>
                    <td><b>{formatPrice(o.total)}</b></td>
                    <td>
                      {formatPaymentLabel(o)}
                      {o.paymentStatus && (
                        <><br /><span style={{ fontSize: 11, fontWeight: 700, color: o.paymentStatus === 'Paid' ? '#16a34a' : '#d97706' }}>{o.paymentStatus === 'Paid' ? '✓ Paid' : o.paymentStatus}</span></>
                      )}
                    </td>
                    <td>
                      <select className="select select--sm" value={o.status || 'Placed'} onChange={(e) => { db.setOrderStatus(o.id, e.target.value); toast(`Order #${o.id} → ${e.target.value}`) }}>
                        {STAGES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <button className="btn btn--sm btn--ghost" onClick={() => setOpen(o)}>View</button>
                        {buildOrderWhatsAppUrl(o) && (
                          <a
                            className="btn btn--sm btn--outline"
                            href={buildOrderWhatsAppUrl(o)}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#15803d', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                            title="Send order status update on WhatsApp"
                          >
                            📲 WhatsApp
                          </a>
                        )}
                        <button className="btn btn--sm btn--outline" onClick={() => { if (!openOrderInvoice(o)) toast('Allow pop-ups to print invoice', { tone: 'error' }) }} title="Print / Download Invoice">
                          <Printer width={13} height={13} /> Invoice
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {open && (
        <Modal title={`Order #${open.id}`} onClose={() => setOpen(null)}>
          <div className="aorder">
            <div className="aorder__meta">
              <div><b>Invoice #</b>INV-{open.orderNumber || String(open.id || '').replace(/^RS-ORD-/i, '')}</div>
              <div><b>Placed</b>{fmtTime(open.placedAt)}</div>
              <div>
                <b>Payment</b>{formatPaymentLabel(open)}{open.coupon ? ` · ${open.coupon}` : ''}
                {open.paymentStatus && (
                  <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: open.paymentStatus === 'Paid' ? '#16a34a' : '#d97706' }}>
                    ({open.paymentStatus})
                  </span>
                )}
              </div>
              <div><b>Status</b><StatusPill status={open.status} /></div>
            </div>
            {open.paymentDetails?.razorpay_payment_id && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 12px', fontSize: 12, marginBottom: 14, color: '#166534' }}>
                <b>Razorpay Payment ID:</b> <code>{open.paymentDetails.razorpay_payment_id}</code>
                {open.paymentDetails.razorpay_order_id && <> · <b>Order ID:</b> <code>{open.paymentDetails.razorpay_order_id}</code></>}
              </div>
            )}
            <div className="mini-lines" style={{ maxHeight: 'none' }}>
              {open.items.map((l) => (
                <div key={l.key} style={{ marginBottom: l.customDetails ? 16 : 6 }}>
                  <div className="mini-line">
                    <img src={l.image} alt="" style={{ width: 50, height: 50, objectFit: 'contain', background: '#f8fafc', borderRadius: 6, border: '1px solid #e2e8f0' }} />
                    <div style={{ flex: 1 }}>
                      <b>{l.name}</b>
                      <span>{[l.color, l.size, l.fabric].filter(Boolean).join(' · ')} · Qty {l.qty}</span>
                    </div>
                    <b>{formatPrice(l.price * l.qty)}</b>
                  </div>

                  {l.customDetails && (
                    <div style={{
                      marginTop: 8,
                      padding: '12px 14px',
                      background: '#f8fafc',
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                        <span style={{ fontWeight: 800, color: '#0e2140', fontSize: 13 }}>
                          🎽 Team: {l.customDetails.teamName} · {l.customDetails.kitPackage || 'Match Kit'}
                        </span>
                        <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11 }}>
                          Fabric: {l.customDetails.fabric || 'Standard'}
                        </span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 6, marginBottom: 10, color: '#475569' }}>
                        <div><b>Collar:</b> {l.customDetails.collar || 'Standard'}</div>
                        <div><b>Font:</b> {l.customDetails.fontStyle || 'Pro Athletic'}</div>
                        <div><b>Sponsor:</b> {l.customDetails.sponsorText || 'None'}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <b>Colors:</b>
                          {l.customDetails.primaryColor && (
                            <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: l.customDetails.primaryColor, border: '1px solid #cbd5e1' }} title={`Primary: ${l.customDetails.primaryColor}`} />
                          )}
                          {l.customDetails.accentColor && (
                            <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: l.customDetails.accentColor, border: '1px solid #cbd5e1' }} title={`Accent: ${l.customDetails.accentColor}`} />
                          )}
                        </div>
                      </div>

                      {/* Squad Table if roster exists */}
                      {Array.isArray(l.customDetails.roster) && l.customDetails.roster.length > 0 && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontWeight: 700, color: '#0f172a' }}>
                              Squad Roster ({l.customDetails.roster.length} Players):
                            </span>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                              onClick={() => {
                                const esc = escHtml
                                const w = window.open('', '_blank')
                                if (w) {
                                  w.document.write(`
                                    <html>
                                      <head>
                                        <title>Factory Spec Sheet - ${esc(l.customDetails.teamName)}</title>
                                        <style>
                                          body { font-family: system-ui, sans-serif; padding: 24px; color: #0f172a; }
                                          h1 { margin: 0 0 4px; font-size: 22px; }
                                          table { width: 100%; border-collapse: collapse; margin-top: 14px; }
                                          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 13px; text-align: left; }
                                          th { background: #f1f5f9; }
                                          .meta { margin: 12px 0; font-size: 13px; line-height: 1.6; }
                                        </style>
                                      </head>
                                      <body>
                                        <h1>RISHIKAR SPORTS - FACTORY SPEC SHEET</h1>
                                        <div class="meta">
                                          <b>Order #:</b> ${esc(open.id)} | <b>Team:</b> ${esc(l.customDetails.teamName)}<br/>
                                          <b>Kit Package:</b> ${esc(l.customDetails.kitPackage || 'Standard')} | <b>Fabric:</b> ${esc(l.customDetails.fabric || 'Standard')}<br/>
                                          <b>Collar:</b> ${esc(l.customDetails.collar || 'Standard')} | <b>Sponsor:</b> ${esc(l.customDetails.sponsorText || 'N/A')}<br/>
                                          <b>Primary Color:</b> ${esc(l.customDetails.primaryColor)} | <b>Accent Color:</b> ${esc(l.customDetails.accentColor)}
                                        </div>
                                        <table>
                                          <thead>
                                            <tr><th>#</th><th>Player Name</th><th>Jersey Number</th><th>Size</th><th>Sleeve</th></tr>
                                          </thead>
                                          <tbody>
                                            ${l.customDetails.roster.map((p, i) => `
                                              <tr>
                                                <td>${i + 1}</td>
                                                <td><b>${esc(p.name || '-')}</b></td>
                                                <td><b>${esc(p.number || '-')}</b></td>
                                                <td><b>${esc(p.size || '-')}</b></td>
                                                <td>${esc(p.sleeve || 'Half')}</td>
                                              </tr>
                                            `).join('')}
                                          </tbody>
                                        </table>
                                        <script>window.print();</script>
                                      </body>
                                    </html>
                                  `)
                                  w.document.close()
                                }
                              }}
                            >
                              🖨️ Print Spec Sheet
                            </button>
                          </div>
                          <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 6, background: '#fff' }}>
                            <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse', textAlign: 'left' }}>
                              <thead>
                                <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                                  <th style={{ padding: '6px 8px' }}>#</th>
                                  <th style={{ padding: '6px 8px' }}>Player Name</th>
                                  <th style={{ padding: '6px 8px' }}>Number</th>
                                  <th style={{ padding: '6px 8px' }}>Size</th>
                                  <th style={{ padding: '6px 8px' }}>Sleeve</th>
                                </tr>
                              </thead>
                              <tbody>
                                {l.customDetails.roster.map((player, pIdx) => (
                                  <tr key={pIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '5px 8px', color: '#64748b' }}>{pIdx + 1}</td>
                                    <td style={{ padding: '5px 8px', fontWeight: 600 }}>{player.name}</td>
                                    <td style={{ padding: '5px 8px', color: '#f97316', fontWeight: 700 }}>{player.number}</td>
                                    <td style={{ padding: '5px 8px' }}>
                                      <span style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>{player.size}</span>
                                    </td>
                                    <td style={{ padding: '5px 8px', color: '#64748b' }}>{player.sleeve || 'Half'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="summary-row"><span>Subtotal</span><span>{formatPrice(open.subtotal)}</span></div>
            {open.discount > 0 && <div className="summary-row"><span>Discount</span><span className="green">−{formatPrice(open.discount)}</span></div>}
            <div className="summary-row"><span>Shipping</span><span>{open.shipping ? formatPrice(open.shipping) : 'Free'}</span></div>
            {open.codFee > 0 && <div className="summary-row"><span>COD fee</span><span>{formatPrice(open.codFee)}</span></div>}
            <div className="summary-row total"><span>Total</span><span>{formatPrice(open.total)}</span></div>
            <div className="acard" style={{ marginTop: 16 }}>
              <h3>Deliver to</h3>
              <p className="small">{open.address?.name}<br />{open.address?.line1}{open.address?.line2 ? `, ${open.address.line2}` : ''}<br />{open.address?.city}, {open.address?.state} – {open.address?.pincode}<br />{open.address?.phone}{open.email ? ` · ${open.email}` : ''}</p>
            </div>
            {Array.isArray(open.timeline) && open.timeline.length > 0 && (
              <div className="acard" style={{ marginTop: 16 }}>
                <h3>Order Timeline</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                  {open.timeline.map((ev, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, color: '#475569' }}>
                      <span><b>{ev.title}:</b> {ev.desc}</span>
                      <span style={{ whiteSpace: 'nowrap', color: '#94a3b8' }}>{ev.time ? fmtTime(ev.time) : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="acard" style={{ marginTop: 16, background: '#f8fafc', border: '1px solid var(--line)' }}>
              <h3 style={{ fontSize: 14, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Truck width={16} height={16} /> Delivery & Courier Tracking
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                <div>
                  <label className="label" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Courier Partner</label>
                  <input
                    className="input input--sm"
                    placeholder="e.g. Delhivery, Blue Dart"
                    defaultValue={open.courier || ''}
                    id={`courier-${open.id}`}
                  />
                </div>
                <div>
                  <label className="label" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Tracking / AWB #</label>
                  <input
                    className="input input--sm"
                    placeholder="e.g. DEL987654321"
                    defaultValue={open.trackingNumber || ''}
                    id={`tracking-${open.id}`}
                  />
                </div>
                <div>
                  <label className="label" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Expected Delivery Date</label>
                  <input
                    className="input input--sm"
                    placeholder="e.g. Mon, 27 Oct"
                    defaultValue={open.expectedDelivery || ''}
                    id={`delivery-${open.id}`}
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    const courier = document.getElementById(`courier-${open.id}`)?.value?.trim() || ''
                    const trackingNumber = document.getElementById(`tracking-${open.id}`)?.value?.trim() || ''
                    const expectedDelivery = document.getElementById(`delivery-${open.id}`)?.value?.trim() || ''
                    db.updateOrderTracking(open.id, { courier, trackingNumber, expectedDelivery })
                    setOpen({ ...open, courier, trackingNumber, expectedDelivery })
                    toast('Tracking details updated successfully!')
                  }}
                >
                  Save Tracking Details
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => { if (!openOrderInvoice(open)) toast('Allow pop-ups to print invoice', { tone: 'error' }) }}
              >
                <Printer width={14} height={14} /> Print / Download Invoice
              </button>
              <a className="btn btn--accent btn--sm" href={`tel:${open.address?.phone}`}>Call customer</a>
              {buildOrderWhatsAppUrl(open) && (
                <a
                  className="btn btn--outline btn--sm"
                  style={{ color: '#15803d', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                  href={buildOrderWhatsAppUrl(open)}
                  target="_blank"
                  rel="noreferrer"
                >
                  📲 Send WhatsApp Update
                </a>
              )}
              <button className="btn btn--sm btn--ghost" style={{ marginLeft: 'auto', color: 'var(--sale)' }} onClick={() => { if (confirm('Delete this order permanently?')) { db.deleteOrder(open.id); setOpen(null) } }}><Trash width={14} height={14} /> Delete</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const blankProduct = {
  name: '', slug: '', price: 0, mrp: null, image: '/products/jersey.png', stock: 100,
  categories: ['jerseys'], subs: ['football-jerseys'], description: '', fabric: '', features: [],
  colors: [{ name: 'Navy', hex: '#0e2140' }], sizes: ['S', 'M', 'L', 'XL'], rating: 4.5, reviews: 0, isNew: true,
}
const SUBS = db.getCategories().subs
const IMAGES = ['jersey', 'polo', 'jacket', 'hoodie', 'pants', 'shorts', 'bag', 'cap', 'bottle'].map((n) => `/products/${n}.png`)

function Products() {
  useDb()
  const { cats: CATS, subs: SUBS } = db.getCategories()
  const { toast } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [edit, setEdit] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [excelPreview, setExcelPreview] = useState(null)
  const [importing, setImporting] = useState(false)
  const [managingCats, setManagingCats] = useState(false)
  const excelFileRef = useRef(null)
  const products = db.getProducts()

  // Smart Sync: If local has items not in MySQL, push all to database
  useEffect(() => {
    api.getProducts().then((res) => {
      if (res && res.data && Array.isArray(res.data)) {
        const local = db.getProducts()
        const remoteSlugs = new Set(res.data.map((p) => p.slug))
        const localOnly = local.filter((p) => !remoteSlugs.has(p.slug))

        if (localOnly.length > 0) {
          console.log(`[Admin] Pushing ${local.length} products to MySQL database...`)
          api.syncProducts(local).then(() => {
            toast(`Auto-synced ${local.length} products to MySQL database!`)
          }).catch(() => {})
        } else if (res.data.length > 0) {
          db.saveProducts(res.data)
        }
      }
    }).catch(() => {})
  }, [])

  const handleManualSync = async () => {
    try {
      setSyncing(true)
      const current = db.getProducts()
      await api.syncProducts(current)
      toast(`✅ All ${current.length} products successfully saved to cPanel MySQL!`)
    } catch (err) {
      toast(`❌ Sync error: ${err.message}`)
    } finally {
      setSyncing(false)
    }
  }

  // 1. Download Excel Template
  const downloadProductTemplate = () => {
    const headers = [
      'Name*', 'Category*', 'Subcategory', 'Price*', 'MRP', 'Stock', 'Sizes', 'Colors', 'Fabric', 'Description', 'ImageURL'
    ]
    const sampleRows = [
      [
        'RS Pro Cricket Jersey',
        'jerseys',
        'cricket-jerseys',
        350,
        599,
        100,
        'S, M, L, XL, 2XL',
        'Navy Blue, White',
        'Dotknit',
        'Professional match jersey with moisture wicking fabric and sublimation print',
        '/products/rs/rs-prod-01.jpg'
      ],
      [
        'RS Athletic Polo T-Shirt',
        'tshirts',
        'polo-tshirts',
        399,
        699,
        80,
        'M, L, XL',
        'Black, Royal Blue',
        'Honeycomb Cotton',
        'Breathable pique polo t-shirt for daily workouts and coaching',
        '/products/rs/rs-prod-02.jpg'
      ],
      [
        'RS Elite Tracksuit (Top + Lower)',
        'teamwear',
        'tracksuits',
        950,
        1499,
        50,
        'S, M, L, XL',
        'Navy Blue, Red',
        'Micro Peach Poly',
        'Complete tournament tracksuit with zip pockets and breathable mesh lining',
        '/products/rs/rs-prod-04.jpg'
      ],
      [
        'RS Official Sports Cap',
        'accessories',
        'caps',
        250,
        450,
        120,
        'Free Size',
        'Navy Blue, Black',
        'Cotton Twill',
        '3D embroidered logo cap with adjustable rear metal buckle',
        '/products/rs/rs-prod-03.jpg'
      ]
    ]

    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows])
    ws['!cols'] = [
      { wch: 32 }, // Name
      { wch: 14 }, // Category
      { wch: 18 }, // Subcategory
      { wch: 10 }, // Price
      { wch: 10 }, // MRP
      { wch: 10 }, // Stock
      { wch: 20 }, // Sizes
      { wch: 22 }, // Colors
      { wch: 20 }, // Fabric
      { wch: 45 }, // Description
      { wch: 30 }, // ImageURL
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Products')
    XLSX.writeFile(wb, 'rishikar_products_template.xlsx')
    toast('📥 Sample Excel template downloaded!')
  }

  // 1b. Export All Live Products to Excel
  const exportProductsToExcel = () => {
    const prods = db.getProducts()
    if (!prods || prods.length === 0) {
      toast('⚠️ No products available to export!')
      return
    }

    const headers = [
      'Name',
      'Category',
      'Subcategory',
      'Price',
      'MRP',
      'Stock',
      'Sizes',
      'Colors',
      'Fabric',
      'Description',
      'ImageURL'
    ]

    const rows = prods.map((p) => [
      p.name || '',
      p.categories?.[0] || 'jerseys',
      p.subs?.[0] || '',
      p.price ?? 0,
      p.mrp || Math.round((p.price || 0) * 1.5),
      p.stock ?? 100,
      (p.sizes || []).join(', '),
      (p.colors || []).map((c) => (typeof c === 'object' ? c.name : c)).filter(Boolean).join(', '),
      (p.fabrics || []).map((f) => (typeof f === 'object' ? f.name : f)).filter(Boolean).join(', '),
      p.description || '',
      p.image || ''
    ])

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
    ws['!cols'] = [
      { wch: 34 }, // Name
      { wch: 15 }, // Category
      { wch: 20 }, // Subcategory
      { wch: 10 }, // Price
      { wch: 10 }, // MRP
      { wch: 10 }, // Stock
      { wch: 22 }, // Sizes
      { wch: 25 }, // Colors
      { wch: 25 }, // Fabric
      { wch: 55 }, // Description
      { wch: 35 }, // ImageURL
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Products')
    const today = new Date().toISOString().slice(0, 10)
    XLSX.writeFile(wb, `rishikar_products_export_${today}.xlsx`)
    toast(`📥 Exported ${prods.length} products to Excel!`)
  }

  // 2. Parse Uploaded Excel File
  const handleExcelUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result)
        const wb = XLSX.read(data, { type: 'array' })
        const sheetName = wb.SheetNames[0]
        const ws = wb.Sheets[sheetName]
        const rawRows = XLSX.utils.sheet_to_json(ws, { defval: '' })

        if (!rawRows || rawRows.length === 0) {
          toast('⚠️ Selected Excel sheet is empty!')
          return
        }

        const existingProducts = db.getProducts()
        const existingMap = new Map(existingProducts.map((p) => [p.slug.toLowerCase(), p]))
        const assignedSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()))

        const parsedList = []
        let newCount = 0
        let updateCount = 0
        let skippedCount = 0

        rawRows.forEach((r) => {
          const row = {}
          for (const [k, v] of Object.entries(r)) {
            row[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v
          }

          const name = String(row.name || row.productname || row.product || row.title || '').trim()
          const price = Number(row.price || row.rate || row.sellingprice || 0)

          if (!name || isNaN(price) || price <= 0) {
            skippedCount++
            return
          }

          const rawMrp = Number(row.mrp || row.originalprice || row.marketprice || 0)
          const mrp = (!isNaN(rawMrp) && rawMrp > price) ? rawMrp : Math.round(price * 1.5)

          const rawStock = Number(row.stock || row.quantity || row.qty || 100)
          const stock = !isNaN(rawStock) && rawStock >= 0 ? rawStock : 100

          let category = String(row.category || row.cat || 'jerseys').toLowerCase().trim()
          if (category.includes('tshirt') || category.includes('polo')) category = 'tshirts'
          else if (category.includes('team') || category.includes('track') || category.includes('lower') || category.includes('short')) category = 'teamwear'
          else if (category.includes('cap') || category.includes('bag') || category.includes('access')) category = 'accessories'
          else if (!['jerseys', 'tshirts', 'teamwear', 'accessories'].includes(category)) category = 'jerseys'

          let sub = String(row.subcategory || row.sub || '').toLowerCase().trim()
          if (sub.includes('bag')) {
            sub = 'kit-bags'
            category = 'accessories'
          } else if (sub.includes('cap') || sub.includes('hat')) {
            sub = 'caps'
            category = 'accessories'
          } else if (sub.includes('hood')) {
            sub = 'hoodies'
            category = 'teamwear'
          } else if (sub.includes('sweater')) {
            sub = 'sweaters'
            category = 'teamwear'
          } else if (sub.includes('short')) {
            sub = 'shorts'
            category = 'teamwear'
          } else if (sub.includes('track')) {
            sub = 'tracksuits'
            category = 'teamwear'
          } else if (sub.includes('lower') || sub.includes('pant')) {
            sub = 'lowers'
            category = 'teamwear'
          } else if (sub.includes('polo')) {
            sub = 'polo-tshirts'
            category = 'tshirts'
          } else if (sub.includes('slev') || sub.includes('sleeveless')) {
            sub = 'sleeveless-tees'
            category = 'tshirts'
          } else if (sub.includes('cricket') || sub.includes('jersey')) {
            sub = 'cricket-jerseys'
            category = 'jerseys'
          } else if (!sub) {
            if (category === 'jerseys') sub = 'cricket-jerseys'
            else if (category === 'tshirts') sub = 'polo-tshirts'
            else if (category === 'teamwear') sub = 'tracksuits'
            else sub = 'caps'
          }

          let sizes = ['S', 'M', 'L', 'XL', 'XXL']
          const rawSizes = row.sizes || row.size
          if (rawSizes) {
            const split = String(rawSizes).split(/[,/|]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)
            if (split.length > 0) sizes = split
          }

          // Images and Gallery
          const rawImgs = String(row.imageurl || row.image || row.images || row.photo || '/products/jersey.png')
            .split(/[,;]+/)
            .map((s) => s.trim())
            .filter(Boolean)
          const image = rawImgs[0] || '/products/jersey.png'
          const gallery = rawImgs.length > 0 ? rawImgs : [image]

          let colors = [{ name: 'Navy Blue', hex: '#0e2140', image }]
          const rawColors = row.colors || row.color
          if (rawColors) {
            const split = String(rawColors).split(/[,/|]+/).map((c) => c.trim()).filter(Boolean)
            if (split.length > 0) {
              colors = split.map((c, idx) => {
                const normC = c.toLowerCase()
                let hex = '#0e2140'
                if (normC.includes('custom') || normC.includes('coustom')) {
                  return { name: 'Customized Team Colors', hex: '#ea580c', image: gallery[idx] || image }
                }
                if (normC.includes('black')) hex = '#111827'
                else if (normC.includes('white')) hex = '#ffffff'
                else if (normC.includes('red')) hex = '#dc2626'
                else if (normC.includes('royal')) hex = '#1e40af'
                else if (normC.includes('navy')) hex = '#0e2140'
                else if (normC.includes('green')) hex = '#16a34a'
                else if (normC.includes('yellow')) hex = '#eab308'
                else if (normC.includes('orange')) hex = '#ea580c'
                else if (normC.includes('maroon')) hex = '#881337'
                else if (normC.includes('grey') || normC.includes('gray')) hex = '#64748b'
                return { name: c, hex, image: gallery[idx] || image }
              })
            }
          }

          const fabric = String(row.fabric || row.material || 'Dotknit / Standard Poly').trim()
          const description = String(row.description || row.desc || `${name} designed for optimal athletic performance and teamwear durability.`).trim()

          // Key features bullet points
          let features = [
            'Premium Sublimation & Team Color Fastness',
            'Moisture-Wicking & Rapid Sweat Evaporation',
            'Reinforced Athletic Seams for Rugged Play',
            'Custom Team Name & Number Printing Available'
          ]
          const rawFeatures = row.features || row.keyfeatures || row.bullets
          if (rawFeatures) {
            const splitFeat = String(rawFeatures).split(/[|\n\r;]+/).map((f) => f.trim()).filter(Boolean)
            if (splitFeat.length > 0) features = splitFeat
          }

          // Generate unique slug using fabric to prevent collapsing variants of same product name
          let baseSlug = String(row.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))
          const fabSlug = fabric ? fabric.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''
          if (fabSlug && !baseSlug.includes(fabSlug)) {
            baseSlug = `${baseSlug}-${fabSlug}`
          }

          // Only consider it an update if an explicit slug was present in Excel AND matches existing product
          const isExplicitSlug = Boolean(row.slug)
          const existing = isExplicitSlug ? existingMap.get(baseSlug.toLowerCase()) : null

          if (existing) {
            updateCount++
            parsedList.push({
              action: 'update',
              slug: existing.slug,
              id: existing.id,
              name,
              category,
              sub,
              price,
              mrp,
              stock,
              sizes,
              colors: existing.colors?.length ? existing.colors : colors,
              fabric,
              description,
              features,
              image: existing.image || image,
              gallery: existing.gallery?.length ? existing.gallery : gallery,
              oldPrice: existing.price,
              oldStock: existing.stock,
            })
          } else {
            // Ensure finalSlug is strictly unique
            let finalSlug = baseSlug
            let counter = 1
            while (assignedSlugs.has(finalSlug.toLowerCase())) {
              finalSlug = `${baseSlug}-${counter++}`
            }
            assignedSlugs.add(finalSlug.toLowerCase())

            newCount++
            parsedList.push({
              action: 'new',
              slug: finalSlug,
              name,
              category,
              sub,
              price,
              mrp,
              stock,
              sizes,
              colors,
              fabric,
              description,
              features,
              image,
              gallery,
              isNew: true,
              rating: 4.8,
              reviews: 14,
            })
          }
        })

        if (parsedList.length === 0) {
          toast('❌ No valid products found. Ensure columns "Name" and "Price" exist.')
          return
        }

        setExcelPreview({
          filename: file.name,
          items: parsedList,
          newCount,
          updateCount,
          skippedCount,
        })
      } catch (err) {
        toast(`❌ Error parsing Excel: ${err.message}`)
      } finally {
        if (e.target) e.target.value = ''
      }
    }
    reader.readAsArrayBuffer(file)
  }

  // 3. Confirm and Save Excel Products
  const handleConfirmExcelImport = async () => {
    if (!excelPreview || !excelPreview.items.length) return
    try {
      setImporting(true)
      const currentProducts = db.getProducts()
      let updatedList = [...currentProducts]
      let maxId = Math.max(0, ...currentProducts.map((p) => Number(p.id) || 0))

      excelPreview.items.forEach((item) => {
        if (item.action === 'update') {
          const idx = updatedList.findIndex((p) => p.slug === item.slug || p.id === item.id)
          if (idx !== -1) {
            updatedList[idx] = {
              ...updatedList[idx],
              price: item.price,
              mrp: item.mrp,
              stock: item.stock,
              fabric: item.fabric || updatedList[idx].fabric,
              description: item.description || updatedList[idx].description,
              features: item.features?.length ? item.features : updatedList[idx].features,
              gallery: item.gallery?.length ? item.gallery : updatedList[idx].gallery,
              colors: item.colors?.length ? item.colors : updatedList[idx].colors,
              categories: [item.category],
              subs: [item.sub],
              sizes: item.sizes,
            }
          }
        } else {
          maxId += 1
          updatedList.unshift({
            id: maxId,
            slug: item.slug,
            name: item.name,
            price: item.price,
            mrp: item.mrp,
            stock: item.stock,
            categories: [item.category],
            subs: [item.sub],
            sizes: item.sizes,
            colors: item.colors,
            fabric: item.fabric,
            description: item.description,
            features: item.features || [],
            image: item.image,
            gallery: item.gallery?.length ? item.gallery : [item.image],
            rating: item.rating || 4.8,
            reviews: item.reviews || 10,
            isNew: true,
            featured: false,
            topSelling: false,
            createdAt: new Date().toISOString(),
          })
        }
      })

      // Save to local storage
      db.saveProducts(updatedList)

      // Sync to MySQL Database
      try {
        await api.syncProducts(updatedList)
        toast(`✅ Success! ${excelPreview.items.length} products imported and synced to MySQL!`)
      } catch (apiErr) {
        toast(`✅ Products saved! (MySQL sync: ${apiErr.message})`)
      }

      setExcelPreview(null)
    } catch (err) {
      toast(`❌ Import failed: ${err.message}`)
    } finally {
      setImporting(false)
    }
  }

  const list = products.filter((p) => (cat === 'All' || p.categories.includes(cat)) && (!q || p.name.toLowerCase().includes(q.toLowerCase())))

  const quick = (slug, patch) => {
    const updated = db.upsertProduct({ slug, ...patch })
    api.syncProducts(updated).catch(() => {})
  }

  return (
    <>
      <header className="admin__head">
        <div><h1>Products</h1><p className="muted">{products.length} products in catalogue · Database connected</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn--outline btn--sm" onClick={exportProductsToExcel} title="Export all catalogue products into Excel (.xlsx) file">
            <Download width={14} height={14} /> Export Excel
          </button>
          <button className="btn btn--outline btn--sm" onClick={downloadProductTemplate} title="Download sample Excel sheet format">
            <Download width={14} height={14} /> Sample Template
          </button>
          <a
            href="/Rishikar_Products_Remaining_33_to_56.xlsx"
            download="Rishikar_Products_Remaining_33_to_56.xlsx"
            className="btn btn--outline btn--sm"
            title="Download ready-to-import Excel sheet with remaining 24 products (items 33 to 56)"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: '#16a34a', color: '#16a34a', fontWeight: 600 }}
          >
            <Download width={14} height={14} /> 📥 Remaining 24 Products (33-56)
          </a>
          <a
            href="/Rishikar_Products_Import_Ready.xlsx"
            download="Rishikar_Products_Import_Ready.xlsx"
            className="btn btn--outline btn--sm"
            title="Download ready-to-import Excel sheet with all 56 products, descriptions, features, and images"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: 'var(--accent)', color: 'var(--accent)', fontWeight: 600 }}
          >
            <Download width={14} height={14} /> 📥 All 56 Products
          </a>
          <a
            href="/gallery.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--outline btn--sm"
            title="Open visual image gallery to copy image URLs for Excel"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            🖼️ Image Catalog
          </a>
          <button className="btn btn--outline btn--sm" onClick={() => excelFileRef.current?.click()} title="Import products in bulk from Excel sheet">
            <Upload width={14} height={14} /> Import Excel
          </button>
          <input
            ref={excelFileRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            style={{ display: 'none' }}
            onChange={handleExcelUpload}
          />
          <button className="btn btn--outline btn--sm" onClick={handleManualSync} disabled={syncing} title="Push all catalogue products directly into cPanel MySQL">
            {syncing ? 'Syncing…' : `☁️ Sync Database (${products.length})`}
          </button>
          <button className="btn btn--outline btn--sm" onClick={() => setManagingCats(true)} title="Manage and delete individual categories">
            <Trash width={14} height={14} /> Categories
          </button>
          <button className="btn btn--primary btn--sm" onClick={() => setEdit({ ...blankProduct })}><Plus width={15} height={15} /> Add product</button>
        </div>
      </header>

      <div className="atools">
        <div className="asearch"><Search /><input placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="tabs">
          {['All', ...CATS.map((c) => c.slug)].map((c) => (
            <button key={c} className={cx('tab', cat === c && 'active')} onClick={() => setCat(c)}>{c === 'All' ? 'All' : CATS.find((x) => x.slug === c).name}</button>
          ))}
        </div>
      </div>

      <div className="acard" style={{ padding: 0 }}>
        <div className="atable-wrap">
          <table className="atable">
            <thead>
              <tr>
                <th style={{ width: 48, textAlign: 'center' }}>#</th>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>MRP</th>
                <th>Stock</th>
                <th>Flags</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p, idx) => (
                <tr key={p.slug || idx}>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b', fontSize: 13, background: 'rgba(0,0,0,0.01)' }}>
                    {idx + 1}
                  </td>
                  <td>
                    <div className="aprod">
                      <img
                        src={db.cleanProductImg ? db.cleanProductImg(p.image) : (p.image || '/products/jersey.png')}
                        onError={(e) => { e.currentTarget.src = '/products/jersey.png' }}
                        alt=""
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <b>{p.name}</b>
                          {p.fabric && (() => {
                            let clean = String(p.fabric).replace(/\(.*?\)/g, '').replace(/[뼽뿯₽₹]+/g, '').trim()
                            if (clean.length > 24) clean = clean.slice(0, 22).trim() + '…'
                            return clean ? (
                              <span style={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', padding: '1px 7px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                                {clean}
                              </span>
                            ) : null
                          })()}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                          {p.id && (
                            <span style={{ background: '#f1f5f9', color: '#475569', padding: '1px 5px', borderRadius: 4, fontSize: 10, fontWeight: 700, border: '1px solid #cbd5e1' }}>
                              ID: #{p.id}
                            </span>
                          )}
                          <span className="muted small">{p.slug}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="small">{CATS.find((c) => c.slug === p.categories[0])?.name || p.categories[0]}</td>
                  <td><input className="input input--cell" type="number" value={p.price} onChange={(e) => quick(p.slug, { price: +e.target.value })} /></td>
                  <td><input className="input input--cell" type="number" value={p.mrp || ''} placeholder="—" onChange={(e) => quick(p.slug, { mrp: e.target.value ? +e.target.value : null })} /></td>
                  <td><input className={cx('input input--cell', p.stock <= 40 && 'is-low')} type="number" value={p.stock} onChange={(e) => quick(p.slug, { stock: +e.target.value })} /></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className={cx('aflag', p.isNew && 'on')} onClick={() => quick(p.slug, { isNew: !p.isNew })}>New</button>
                    <button className={cx('aflag', p.featured && 'on')} onClick={() => quick(p.slug, { featured: !p.featured, topSelling: !p.featured })}>Top</button>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn--sm btn--ghost" onClick={() => setEdit(p)}>Edit</button>
                    <button className="icon-btn" style={{ width: 34, height: 34, color: 'var(--sale)' }} onClick={() => { if (confirm(`Delete “${p.name}”?`)) { db.deleteProduct(p.slug); toast('Product deleted') } }} aria-label="Delete"><Trash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>Price, MRP and stock save as you type. Changes show on the storefront after a page refresh.</p>

      {edit && (
        <ProductEditor
          product={edit}
          onClose={() => setEdit(null)}
          onSave={async (p) => {
            const isNew = !edit?.id
            db.upsertProduct(p)
            setEdit(null)
            toast('Product saved! Syncing to live database...')
            try {
              if (isNew) {
                await api.createProduct(p)
              } else {
                await api.updateProduct(p.slug, p).catch(() => api.createProduct(p))
              }
              toast('✅ Product saved and live across all devices!')
            } catch (err) {
              console.warn('[Auto-sync failed]', err)
              toast(`⚠️ Saved locally (Database sync: ${err.message})`)
            }
          }}
          onDelete={async (slug) => {
            if (confirm(`Delete “${edit.name}” permanently?`)) {
              const updated = db.deleteProduct(slug)
              setEdit(null)
              toast('Product deleted! Auto-syncing...')
              try {
                await api.syncProducts(updated)
                toast('✅ Deleted and synced to live database!')
              } catch (err) {
                toast('Product deleted locally')
              }
            }
          }}
        />
      )}

      {excelPreview && (
        <Modal width={980} title={`Import Products from Excel (${excelPreview.filename})`} onClose={() => setExcelPreview(null)}>
          <div style={{ padding: '4px 0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px' }}>
                <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Total Detected</span>
                <b style={{ display: 'block', fontSize: 22, color: '#0f172a', marginTop: 4 }}>{excelPreview.items.length} Products</b>
              </div>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px' }}>
                <span style={{ fontSize: 11, color: '#16a34a', textTransform: 'uppercase', fontWeight: 700 }}>New Products</span>
                <b style={{ display: 'block', fontSize: 22, color: '#15803d', marginTop: 4 }}>+{excelPreview.newCount} to Add</b>
              </div>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '12px 16px' }}>
                <span style={{ fontSize: 11, color: '#2563eb', textTransform: 'uppercase', fontWeight: 700 }}>Existing Products</span>
                <b style={{ display: 'block', fontSize: 22, color: '#1d4ed8', marginTop: 4 }}>⟳ {excelPreview.updateCount} to Update</b>
              </div>
              {excelPreview.skippedCount > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px' }}>
                  <span style={{ fontSize: 11, color: '#d97706', textTransform: 'uppercase', fontWeight: 700 }}>Skipped</span>
                  <b style={{ display: 'block', fontSize: 22, color: '#b45309', marginTop: 4 }}>{excelPreview.skippedCount} Empty/Invalid</b>
                </div>
              )}
            </div>

            <div style={{ maxHeight: 360, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 10, marginBottom: 16 }}>
              <table className="atable" style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th style={{ width: 44, textAlign: 'center' }}>#</th>
                    <th>Action</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Selling Price</th>
                    <th>MRP</th>
                    <th>Stock</th>
                    <th>Sizes</th>
                  </tr>
                </thead>
                <tbody>
                  {excelPreview.items.map((item, idx) => (
                    <tr key={idx}>
                      <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--muted)', fontSize: 12 }}>
                        {idx + 1}
                      </td>
                      <td>
                        {item.action === 'new' ? (
                          <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                            + NEW
                          </span>
                        ) : (
                          <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                            ⟳ UPDATE
                          </span>
                        )}
                      </td>
                      <td>
                        <b>{item.name}</b>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{item.fabric}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{item.category}</td>
                      <td>
                        <b>₹{item.price}</b>
                        {item.action === 'update' && item.oldPrice !== item.price && (
                          <span style={{ fontSize: 11, color: 'var(--muted)', textDecoration: 'line-through', marginLeft: 6 }}>
                            ₹{item.oldPrice}
                          </span>
                        )}
                      </td>
                      <td>₹{item.mrp}</td>
                      <td>{item.stock} pcs</td>
                      <td style={{ fontSize: 12 }}>{item.sizes.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, alignItems: 'center' }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setExcelPreview(null)} disabled={importing}>
                Cancel
              </button>
              <button className="btn btn--primary" onClick={handleConfirmExcelImport} disabled={importing}>
                <Check width={16} height={16} />
                {importing ? 'Importing & Syncing…' : `Confirm & Import ${excelPreview.items.length} Products`}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {managingCats && <CategoryManagerModal onClose={() => setManagingCats(false)} />}
    </>
  )
}

function CategoryManagerModal({ onClose, onCategoryDeleted }) {
  const { cats: CATS } = db.getCategories()
  const { toast } = useStore()
  useDb()

  return (
    <Modal title="Manage & Delete Categories" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 320, padding: '4px 0' }}>
        <p className="small muted">
          Click <b>Delete</b> next to any category to permanently remove it from the store:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
          {CATS.map((c) => {
            const isBase = ['jerseys', 'tshirts', 'teamwear', 'accessories'].includes(c.slug)
            return (
              <div
                key={c.slug}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: 'var(--paper, #fff)',
                  border: '1px solid var(--line, #e2e8f0)',
                  gap: 12,
                }}
              >
                <div>
                  <b style={{ fontSize: 14 }}>{c.name}</b>
                  <div className="small muted">slug: <code>{c.slug}</code> {isBase ? '· (Standard)' : '· (Custom)'}</div>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  style={{ color: 'var(--sale, #dc2626)', fontWeight: 600, fontSize: 12 }}
                  onClick={() => {
                    if (window.confirm(`Delete category "${c.name}"? All sub-categories under it will also be deleted.`)) {
                      db.deleteCategory(c.slug)
                      if (onCategoryDeleted) onCategoryDeleted(c.slug)
                      toast(`Category "${c.name}" deleted successfully!`)
                    }
                  }}
                >
                  <Trash width={13} height={13} /> Delete
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}

function ProductEditor({ product, onClose, onSave, onDelete }) {
  useDb()
  const { cats: CATS, subs: SUBS } = db.getCategories()
  const [managingCats, setManagingCats] = useState(false)
  const isNewProduct = !product.id
  const { toast } = useStore()
  const mainFileInputRef = useRef(null)
  const hoverFileInputRef = useRef(null)
  const colorFileInputRef = useRef(null)
  const [activeColorIdx, setActiveColorIdx] = useState(null)
  const [uploading, setUploading] = useState(false)

  const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', 'Free Size']
  const COLOR_PRESETS = [
    { name: 'Navy Blue', hex: '#0e2140' },
    { name: 'Royal Blue', hex: '#1e40af' },
    { name: 'Black', hex: '#111827' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Red', hex: '#dc2626' },
    { name: 'Maroon', hex: '#881337' },
    { name: 'Emerald Green', hex: '#059669' },
    { name: 'Yellow', hex: '#eab308' },
    { name: 'Orange', hex: '#ea580c' },
    { name: 'Gray', hex: '#4b5563' },
  ]
  const FABRIC_PRESETS = ['Superpoly', 'Dotknit', 'PMC', '4 Way Lycra', 'Dry-Fit Mesh', 'Interlock', 'Micro Polyester']

  const existingHover = (product.gallery && Array.isArray(product.gallery))
    ? product.gallery.find((g) => g !== product.image) || ''
    : ''

  const defaultCat = product.categories?.length ? product.categories[0] : (CATS[0]?.slug || 'jerseys')
  const defaultSubs = product.subs?.length ? product.subs : ((SUBS[defaultCat] || [])[0] ? [(SUBS[defaultCat] || [])[0]] : [])

  const [f, setF] = useState({
    ...product,
    price: product.price || 0,
    mrp: product.mrp || '',
    stock: product.stock !== undefined ? product.stock : 100,
    gst: product.gst !== undefined ? product.gst : 5,
    categories: product.categories?.length ? product.categories : [defaultCat],
    subs: defaultSubs,
    features: (product.features || []).join('\n'),
    image: product.image || '/products/jersey.png',
    hoverImage: product.hoverImage || existingHover,
  })

  // Colors State with individual image support
  const [colors, setColors] = useState(() => {
    if (product.colors && Array.isArray(product.colors) && product.colors.length) {
      return product.colors.map((c) => ({
        name: c.name || 'Color',
        hex: c.hex || '#0e2140',
        image: c.image || product.image || '',
      }))
    }
    return [{ name: 'Navy Blue', hex: '#0e2140', image: product.image || '' }]
  })
  const [cName, setCName] = useState('')
  const [cHex, setCHex] = useState('#1e40af')

  // Sizes State
  const [sizes, setSizes] = useState(() => {
    return product.sizes && Array.isArray(product.sizes) && product.sizes.length ? product.sizes : ['S', 'M', 'L', 'XL']
  })
  const [customSize, setCustomSize] = useState('')

  // Fabric / Quality Variants State
  const [fabricOptions, setFabricOptions] = useState(() => {
    return product.fabricOptions && Array.isArray(product.fabricOptions) ? product.fabricOptions : []
  })
  const [fabName, setFabName] = useState('')
  const [fabRate, setFabRate] = useState(product.price || 420)

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  // Generic File Upload with local fallback
  const uploadGeneric = async (file) => {
    if (!file) return null
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (ev) => {
        const localPreview = ev.target?.result
        try {
          setUploading(true)
          const res = await api.uploadImage(file)
          resolve(res && res.url ? res.url : localPreview)
        } catch {
          resolve(localPreview)
        } finally {
          setUploading(false)
        }
      }
      reader.readAsDataURL(file)
    })
  }

  // Helper: update main photo AND sync any color variants that still pointed to the old main photo
  const applyMainPhoto = (newUrl) => {
    setF((prev) => {
      const oldUrl = prev.image
      setColors((prevColors) =>
        prevColors.map((c) => (!c.image || c.image === oldUrl ? { ...c, image: newUrl } : c))
      )
      return { ...prev, image: newUrl }
    })
  }

  // Main Photo Upload
  const handleMainPhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = await uploadGeneric(file)
    if (url) {
      applyMainPhoto(url)
      toast('Main front photo updated!')
    }
    if (mainFileInputRef.current) mainFileInputRef.current.value = ''
  }

  // Hover / Back Photo Upload
  const handleHoverPhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = await uploadGeneric(file)
    if (url) {
      setF((prev) => ({ ...prev, hoverImage: url }))
      toast('Hover back photo updated!')
    }
    if (hoverFileInputRef.current) hoverFileInputRef.current.value = ''
  }

  // Specific Color Variant Photo Upload
  const triggerColorPhotoUpload = (idx) => {
    setActiveColorIdx(idx)
    colorFileInputRef.current?.click()
  }

  const handleColorPhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || activeColorIdx === null) return
    const url = await uploadGeneric(file)
    if (url) {
      setColors((prev) => prev.map((c, i) => i === activeColorIdx ? { ...c, image: url } : c))
      toast(`Photo updated for ${colors[activeColorIdx]?.name || 'color'}!`)
    }
    setActiveColorIdx(null)
    if (colorFileInputRef.current) colorFileInputRef.current.value = ''
  }

  // Toggle Size
  const toggleSize = (sz) => {
    setSizes((prev) => (prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]))
  }
  const addCustomSize = (e) => {
    e.preventDefault()
    const sz = customSize.trim().toUpperCase()
    if (!sz) return
    if (!sizes.includes(sz)) setSizes([...sizes, sz])
    setCustomSize('')
  }

  // Add Color
  const addColor = (name, hex) => {
    const n = (name || cName).trim()
    const h = hex || cHex
    if (!n) return
    if (!colors.some((c) => c.name.toLowerCase() === n.toLowerCase())) {
      setColors([...colors, { name: n, hex: h, image: f.image }])
    }
    setCName('')
  }
  const removeColor = (idx) => {
    setColors(colors.filter((_, i) => i !== idx))
  }

  // Fabric / Variants
  const addFabric = (name, rate) => {
    const fn = (name || fabName).trim()
    const fr = Number(rate !== undefined ? rate : fabRate) || Number(f.price) || 0
    if (!fn) return
    if (!fabricOptions.some((item) => item.name.toLowerCase() === fn.toLowerCase())) {
      setFabricOptions([...fabricOptions, { name: fn, rate: fr }])
    }
    setFabName('')
  }
  const removeFabric = (idx) => {
    setFabricOptions(fabricOptions.filter((_, i) => i !== idx))
  }
  const updateFabricRate = (idx, rate) => {
    setFabricOptions(fabricOptions.map((item, i) => (i === idx ? { ...item, rate: Number(rate) } : item)))
  }

  const save = (e) => {
    e.preventDefault()
    if (!f.name || !f.name.trim()) {
      toast('Product name is required!')
      return
    }
    const fullGallery = [f.image, f.hoverImage].filter(Boolean)
    colors.forEach((c) => {
      if (c.image && !fullGallery.includes(c.image)) fullGallery.push(c.image)
    })
    const uniqueGallery = [...new Set(fullGallery)]

    const isNew = !product.id
    let finalSlug = f.slug || slugify(f.name)
    if (isNew) {
      const existingProducts = db.getProducts()
      let counter = 1
      let candidate = finalSlug
      if (f.fabric) {
        const fabSlug = slugify(f.fabric)
        if (fabSlug && !candidate.includes(fabSlug)) {
          candidate = `${finalSlug}-${fabSlug}`
        }
      }
      let testSlug = candidate
      while (existingProducts.some((p) => p.slug && p.slug.toLowerCase() === testSlug.toLowerCase())) {
        testSlug = `${candidate}-${counter++}`
      }
      finalSlug = testSlug
    }

    onSave({
      ...product,
      name: f.name.trim(),
      slug: finalSlug,
      price: +f.price || 0,
      mrp: f.mrp ? +f.mrp : null,
      stock: +f.stock || 0,
      gst: Number(f.gst) || 5,
      image: f.image,
      hoverImage: f.hoverImage || '',
      gallery: uniqueGallery.length ? uniqueGallery : [f.image],
      categories: [f.categories[0]],
      subs: f.subs,
      description: f.description,
      fabric: f.fabric || (fabricOptions[0]?.name ? `${fabricOptions[0].name} Performance Knit` : ''),
      features: f.features.split('\n').map((x) => x.trim()).filter(Boolean),
      colors: colors.length ? colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        image: c.image || f.image,
        images: [c.image || f.image],
      })) : [{ name: 'Standard', hex: '#0e2140', image: f.image, images: [f.image] }],
      sizes: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
      fabricOptions: fabricOptions,
      isNew: !!f.isNew,
      featured: !!f.featured,
      rating: +f.rating || 4.8,
      reviews: +f.reviews || 0,
    })
  }

  const cat = f.categories[0]
  return (
    <Modal title={isNewProduct ? 'Add product' : `Edit: ${product.name}`} onClose={onClose} className="modal--admin-wide">
      <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <div className="modal__body">
          <div className="admin-editor-layout">
            {/* Left Column: General Info, Pricing, Description */}
            <div>
              <div className="admin-card-section">
                <h4>General Information & Pricing</h4>
                <div className="form-grid">
                  <div className="field span-2">
                    <label>Product Name</label>
                    <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: isNewProduct ? slugify(e.target.value) : f.slug })} placeholder="e.g. RS Pro Sublimated Match Jersey" />
                  </div>

                  <div className="field">
                    <label>Selling Price (₹)</label>
                    <input className="input" type="number" required min="0" value={f.price} onChange={set('price')} />
                  </div>
                  <div className="field">
                    <label>MRP (₹, optional)</label>
                    <input className="input" type="number" min="0" value={f.mrp || ''} onChange={set('mrp')} placeholder="Crossed-out price" />
                  </div>

                  <div className="field">
                    <label>Stock Quantity</label>
                    <input className="input" type="number" min="0" value={f.stock} onChange={set('stock')} />
                  </div>
                  <div className="field">
                    <label>GST / Tax Rate (%)</label>
                    <select className="select" value={f.gst} onChange={set('gst')}>
                      <option value="5">5% (Apparel / Sportswear standard)</option>
                      <option value="12">12% (Caps, Bags & Accessories)</option>
                      <option value="18">18% (Standard Rate)</option>
                      <option value="0">0% (Tax Exempt)</option>
                    </select>
                  </div>

                  <div className="field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ margin: 0 }}>Primary Category</label>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn--link btn--sm"
                          style={{ fontSize: 11, fontWeight: 700, color: 'var(--orange)', padding: 0, textDecoration: 'none' }}
                          onClick={() => {
                            const name = window.prompt('Enter new category name (e.g. Footwear, Badminton, Caps, Gym Wear):')
                            if (name && name.trim()) {
                              db.addCategory(name.trim())
                              const newSlug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                              setF({ ...f, categories: [newSlug], subs: [] })
                              toast(`Category "${name.trim()}" added successfully!`)
                            }
                          }}
                        >
                          + Add Category
                        </button>
                        <button
                          type="button"
                          className="btn btn--link btn--sm"
                          title="Manage and delete single categories"
                          style={{ fontSize: 11, fontWeight: 700, color: 'var(--sale, #dc2626)', padding: 0, textDecoration: 'none' }}
                          onClick={() => setManagingCats(true)}
                        >
                          🗑️ Manage / Delete Categories
                        </button>
                      </div>
                    </div>
                    <select
                      className="select"
                      value={cat}
                      onChange={(e) => {
                        const newCat = e.target.value
                        const availableSubs = SUBS[newCat] || []
                        setF({ ...f, categories: [newCat], subs: availableSubs[0] ? [availableSubs[0]] : [] })
                      }}
                    >
                      {CATS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Product Slug (URL)</label>
                    <input className="input" value={f.slug || ''} onChange={set('slug')} placeholder="auto-generated-slug" />
                  </div>

                  <div className="field span-2">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ margin: 0 }}>Sub-categories</label>
                      <button
                        type="button"
                        className="btn btn--link btn--sm"
                        style={{ fontSize: 11, fontWeight: 700, color: 'var(--orange)', padding: 0, textDecoration: 'none' }}
                        onClick={() => {
                          const currentCatObj = CATS.find((c) => c.slug === cat)
                          const currentCatName = currentCatObj?.name || cat
                          const subName = window.prompt(`Enter new sub-category for "${currentCatName}" (e.g. Running Shoes, Spikes, Training Kit):`)
                          if (subName && subName.trim()) {
                            db.addSubCategory(cat, subName.trim())
                            const subSlug = subName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                            setF({ ...f, subs: [...(f.subs || []), subSlug] })
                            toast(`Sub-category "${subName.trim()}" added to ${currentCatName}!`)
                          }
                        }}
                      >
                        + Add Sub-category
                      </button>
                    </div>
                    <div className="achips" style={{ flexWrap: 'wrap', gap: 6 }}>
                      {(SUBS[cat] || []).map((s) => {
                        const isSubActive = (f.subs || []).includes(s)
                        return (
                          <div
                            key={s}
                            className={cx('chip', isSubActive && 'active')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', paddingRight: 6 }}
                          >
                            <span
                              onClick={() => setF({
                                ...f,
                                subs: isSubActive
                                  ? f.subs.filter((x) => x !== s)
                                  : [...(f.subs || []), s]
                              })}
                            >
                              {s.replace(/-/g, ' ')}
                            </span>
                            <span
                              title={`Delete sub-category "${s.replace(/-/g, ' ')}"`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                fontSize: 11,
                                fontWeight: 'bold',
                                lineHeight: 1,
                                opacity: 0.6,
                                cursor: 'pointer',
                              }}
                              onClick={(e) => {
                                e.stopPropagation()
                                if (window.confirm(`Delete sub-category "${s.replace(/-/g, ' ')}"?`)) {
                                  db.deleteSubCategory(cat, s)
                                  setF({
                                    ...f,
                                    subs: (f.subs || []).filter((x) => x !== s)
                                  })
                                  toast(`Sub-category "${s.replace(/-/g, ' ')}" deleted!`)
                                }
                              }}
                            >
                              ✕
                            </span>
                          </div>
                        )
                      })}
                      {(!SUBS[cat] || SUBS[cat].length === 0) && (
                        <span className="muted small" style={{ fontStyle: 'italic', padding: '4px 0' }}>
                          No sub-categories yet. Click "+ Add Sub-category" above to add one.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="admin-card-section">
                <h4>Description & Specifications</h4>
                <div className="form-grid">
                  <div className="field span-2">
                    <label>Product Description</label>
                    <textarea className="textarea" style={{ minHeight: 75 }} value={f.description} onChange={set('description')} placeholder="Detailed description of the product, manufacturing standards, etc." />
                  </div>
                  <div className="field span-2">
                    <label>Primary Fabric Specification</label>
                    <input className="input" value={f.fabric || ''} onChange={set('fabric')} placeholder="e.g. 150 GSM Micro Polyester, Breathable & Quick Dry" />
                  </div>
                  <div className="field span-2">
                    <label>Key Features (one per line)</label>
                    <textarea className="textarea" style={{ minHeight: 75 }} value={f.features} onChange={set('features')} placeholder="Sublimation printing&#10;Breathable fabric&#10;Custom team name & numbers" />
                  </div>
                  <div className="field span-2" style={{ flexDirection: 'row', gap: 24, paddingTop: 6 }}>
                    <label className="check"><input type="checkbox" checked={!!f.isNew} onChange={(e) => setF({ ...f, isNew: e.target.checked })} /> Mark as “New Arrival”</label>
                    <label className="check"><input type="checkbox" checked={!!f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> Mark as “Best Seller / Top”</label>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Media, Colors, Sizes, Fabric Variants */}
            <div>
              {/* Hidden file inputs */}
              <input type="file" ref={mainFileInputRef} style={{ display: 'none' }} accept="image/*" onChange={handleMainPhotoUpload} />
              <input type="file" ref={hoverFileInputRef} style={{ display: 'none' }} accept="image/*" onChange={handleHoverPhotoUpload} />
              <input type="file" ref={colorFileInputRef} style={{ display: 'none' }} accept="image/*" onChange={handleColorPhotoUpload} />

              {/* Photo Upload Section: Main + Hover Photo */}
              <div className="admin-card-section">
                <h4>Product Photos (Front & Hover)</h4>
                <div className="a-media-grid">
                  {/* Main Front Photo */}
                  <div className="a-media-card">
                    <div className="a-media-card-title">
                      <span>Front Photo (Main)</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span className="badge badge--new" style={{ fontSize: 10, padding: '2px 6px' }}>Default</span>
                        {f.image && f.image !== '/products/jersey.png' && (
                          <button type="button" className="icon-btn" style={{ width: 20, height: 20, color: 'var(--sale)' }} onClick={() => applyMainPhoto('')} title="Clear current photo URL">
                            <X width={12} height={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    <img className="a-media-card-prev" src={f.image || '/products/jersey.png'} alt="Front View" onError={(e) => { e.target.src = '/products/jersey.png' }} />
                    <button type="button" className="btn btn--sm btn--primary" style={{ width: '100%', fontSize: 11 }} onClick={() => mainFileInputRef.current?.click()} disabled={uploading}>
                      <Upload width={12} height={12} /> {uploading ? 'Uploading…' : 'Upload Front Photo'}
                    </button>
                    <input className="input" style={{ fontSize: 11, height: 28 }} value={f.image} onChange={(e) => applyMainPhoto(e.target.value)} placeholder="Image URL: /products/..." />
                  </div>

                  {/* Hover / Back Photo */}
                  <div className="a-media-card">
                    <div className="a-media-card-title">
                      <span>Hover Photo (Back)</span>
                      {f.hoverImage && (
                        <button type="button" className="icon-btn" style={{ width: 20, height: 20, color: 'var(--sale)' }} onClick={() => setF({ ...f, hoverImage: '' })} title="Remove hover photo">
                          <X width={12} height={12} />
                        </button>
                      )}
                    </div>
                    {f.hoverImage ? (
                      <img className="a-media-card-prev" src={f.hoverImage} alt="Hover View" onError={(e) => { e.target.src = '/products/jersey.png' }} />
                    ) : (
                      <div className="a-media-card-empty" onClick={() => hoverFileInputRef.current?.click()} style={{ cursor: 'pointer' }}>
                        <Plus width={18} height={18} />
                        <span>Add Hover / Back Photo</span>
                      </div>
                    )}
                    <button type="button" className="btn btn--sm btn--outline" style={{ width: '100%', fontSize: 11 }} onClick={() => hoverFileInputRef.current?.click()} disabled={uploading}>
                      <Upload width={12} height={12} /> {uploading ? 'Uploading…' : (f.hoverImage ? 'Change Hover Photo' : 'Upload Hover Photo')}
                    </button>
                    <input className="input" style={{ fontSize: 11, height: 28 }} value={f.hoverImage || ''} onChange={set('hoverImage')} placeholder="Image URL: /products/..." />
                  </div>
                </div>
                <p className="small muted" style={{ margin: '4px 0 10px', fontSize: 11.5 }}>
                  💡 <b>Hover Photo:</b> Card par mouse le jaane par yeh photo dikhegi aur product page par 2nd photo banegi.
                </p>

                <p className="small muted" style={{ margin: '8px 0 6px', fontSize: 12 }}>Or pick from existing catalogue photos:</p>
                <div className="aimgs">
                  {IMAGES.map((src) => (
                    <button type="button" key={src} className={cx('aimg', f.image === src && 'active')} onClick={() => applyMainPhoto(src)}>
                      <img src={src} alt="" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Management with Individual Photo Upload */}
              <div className="admin-card-section">
                <h4>Color Variants & Photos ({colors.length})</h4>
                <p className="small muted" style={{ margin: '0 0 10px', fontSize: 12 }}>
                  Har color ke liye alag photo set kar sakte hain — customer jab storefront par color chunta hai, photo automatically switch hoti hai.
                </p>

                <div className="a-color-table">
                  {colors.map((c, i) => (
                    <div className="a-color-row" key={i}>
                      <span className="a-color-dot" style={{ background: c.hex }} />
                      <b style={{ fontSize: 13, minWidth: 90 }}>{c.name}</b>
                      <img className="a-color-thumb" src={c.image || f.image} alt={c.name} onError={(e) => { e.target.src = f.image }} />
                      <button type="button" className="btn btn--sm btn--outline" style={{ fontSize: 11, padding: '3px 8px', height: 28 }} onClick={() => triggerColorPhotoUpload(i)} disabled={uploading} title="Upload photo for this color variant">
                        <Upload width={12} height={12} /> {c.image && c.image !== f.image ? 'Change Photo' : 'Upload Color Photo'}
                      </button>
                      <button type="button" className="icon-btn" style={{ marginLeft: 'auto', color: 'var(--sale)', width: 28, height: 28 }} onClick={() => removeColor(i)} title="Remove color variant">
                        <X width={13} height={13} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                  <input className="input" style={{ width: 140, height: 34 }} placeholder="Color name" value={cName} onChange={(e) => setCName(e.target.value)} />
                  <input type="color" style={{ width: 40, height: 34, padding: 2, border: '1px solid var(--line)', borderRadius: 8, cursor: 'pointer' }} value={cHex} onChange={(e) => setCHex(e.target.value)} title="Pick hex code" />
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => addColor()}><Plus width={14} height={14} /> Add Color</button>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  <span className="small muted" style={{ alignSelf: 'center', marginRight: 4, fontSize: 11 }}>Presets:</span>
                  {COLOR_PRESETS.map((p) => (
                    <button type="button" key={p.name} className="chip" style={{ fontSize: 11, height: 26, padding: '0 8px' }} onClick={() => addColor(p.name, p.hex)}>
                      <span className="a-color-dot" style={{ background: p.hex, width: 10, height: 10, marginRight: 4, display: 'inline-block' }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sizes Selection */}
              <div className="admin-card-section">
                <h4>Available Sizes ({sizes.length} selected)</h4>
                <div className="a-size-grid">
                  {STANDARD_SIZES.map((sz) => (
                    <button type="button" key={sz} className={cx('a-size-btn', sizes.includes(sz) && 'active')} onClick={() => toggleSize(sz)}>
                      {sz}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
                  <input className="input" style={{ width: 180, height: 34 }} placeholder="Custom size (e.g. 28, 30)" value={customSize} onChange={(e) => setCustomSize(e.target.value)} />
                  <button type="button" className="btn btn--sm btn--outline" onClick={addCustomSize}><Plus width={14} height={14} /> Add Size</button>
                </div>
              </div>

              {/* Fabric & Variants Quality Options */}
              <div className="admin-card-section">
                <h4>Fabric Variants & Rates ({fabricOptions.length})</h4>
                {fabricOptions.length > 0 ? (
                  <div className="a-fab-list" style={{ marginBottom: 12 }}>
                    {fabricOptions.map((item, i) => (
                      <div className="a-fab-row" key={i}>
                        <span className="a-fab-name">{item.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13, color: 'var(--muted)' }}>₹</span>
                          <input className="input a-fab-rate" type="number" min="0" value={item.rate} onChange={(e) => updateFabricRate(i, e.target.value)} />
                        </div>
                        <button type="button" className="icon-btn" style={{ color: 'var(--sale)', width: 30, height: 30 }} onClick={() => removeFabric(i)} title="Remove fabric variant"><Trash width={14} height={14} /></button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="small muted" style={{ marginBottom: 10 }}>No custom fabric variants yet. Base price (₹{f.price}) will apply.</p>
                )}

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input className="input" style={{ width: 160, height: 34 }} placeholder="Fabric name (e.g. Dotknit)" value={fabName} onChange={(e) => setFabName(e.target.value)} />
                  <input className="input" style={{ width: 100, height: 34 }} type="number" placeholder="₹ Rate" value={fabRate} onChange={(e) => setFabRate(e.target.value)} />
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => addFabric()}><Plus width={14} height={14} /> Add Variant</button>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  <span className="small muted" style={{ alignSelf: 'center', marginRight: 4 }}>Add sports fabric:</span>
                  {FABRIC_PRESETS.map((name) => (
                    <button type="button" key={name} className="chip" style={{ fontSize: 11, height: 26, padding: '0 8px' }} onClick={() => addFabric(name, f.price)}>
                      + {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Modal Footer */}
        <div className="modal__foot">
          <div>
            {!isNewProduct && onDelete && (
              <button type="button" className="btn btn--sm btn--ghost" style={{ color: 'var(--sale)', display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => onDelete(product.slug)}>
                <Trash width={15} height={15} /> Delete Product
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn--primary" style={{ minWidth: 130 }}>Save Product</button>
          </div>
        </div>
        {managingCats && (
          <CategoryManagerModal
            onClose={() => setManagingCats(false)}
            onCategoryDeleted={(deletedSlug) => {
              if (cat === deletedSlug) {
                const remaining = db.getCategories().cats
                const fallbackCat = remaining[0]?.slug || 'jerseys'
                const fallbackSubs = db.getCategories().subs[fallbackCat] || []
                setF({ ...f, categories: [fallbackCat], subs: fallbackSubs[0] ? [fallbackSubs[0]] : [] })
              }
            }}
          />
        )}
      </form>
    </Modal>
  )
}

function Enquiries() {
  useDb()
  const { toast } = useStore()
  const [filter, setFilter] = useState('All')
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    setSyncing(true)
    db.syncEnquiriesFromServer().finally(() => setSyncing(false))
  }, [])

  const handleRefresh = async () => {
    setSyncing(true)
    try {
      const list = await db.syncEnquiriesFromServer()
      toast(`Synced ${list.length} enquiries from server`)
    } catch (err) {
      toast('Sync failed: ' + err.message, { tone: 'error' })
    } finally {
      setSyncing(false)
    }
  }

  const all = db.getEnquiries()
  const statuses = [...new Set([...ENQ_STATUS, ...all.map((e) => e.status).filter(Boolean)])]
  const list = all.filter((e) => filter === 'All' || e.status === filter)
  return (
    <>
      <header className="admin__head">
        <div>
          <h1>Enquiries</h1>
          <p className="muted">{all.length} total · Bulk quote requests and contact messages from the site</p>
        </div>
        <button className="btn btn--outline btn--sm" onClick={handleRefresh} disabled={syncing}>
          {syncing ? 'Syncing…' : '↻ Refresh Enquiries'}
        </button>
      </header>
      <div className="atools">
        <div className="tabs">{['All', ...statuses].map((s) => <button key={s} className={cx('tab', filter === s && 'active')} onClick={() => setFilter(s)}>{s}</button>)}</div>
      </div>
      {list.length === 0 ? (
        <div className="acard"><p className="muted small" style={{ padding: '24px 0', textAlign: 'center' }}>No enquiries yet. Submit the form on the Custom Kits page to see one here.</p></div>
      ) : (
        <div className="aenq">
          {list.map((e) => (
            <article className="acard aenq__item" key={e.id}>
              <div className="aenq__top">
                <div>
                  <b>{e.name || 'Unnamed'}</b>
                  <span className="muted small"> · {e.type} · {fmtTime(e.at)}</span>
                  {e.org && <div className="muted small">{e.org}</div>}
                </div>
                <select className="select select--sm" value={e.status} onChange={(ev) => { db.setEnquiryStatus(e.id, ev.target.value); toast('Enquiry updated') }}>
                  {statuses.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              {(e.product || e.qty || e.topic || e.fabricPreference || e.budgetPerPiece) && (
                <div className="aenq__tags">
                  {e.product && <span className="chip">{e.product}</span>}
                  {e.qty && <span className="chip">{e.qty} pcs</span>}
                  {e.topic && <span className="chip">{e.topic}</span>}
                  {e.fabricPreference && e.fabricPreference !== 'Any' && <span className="chip">{e.fabricPreference}</span>}
                  {e.budgetPerPiece && e.budgetPerPiece !== 'Standard' && <span className="chip">{e.budgetPerPiece}</span>}
                </div>
              )}
              {e.message && <p className="small" style={{ marginTop: 10 }}>{e.message}</p>}
              <div className="aenq__foot">
                {e.phone && (
                  <a
                    className="btn btn--sm btn--accent"
                    href={`https://wa.me/${toWaPhone(e.phone)}?text=${encodeURIComponent(
                      `*RISHIKAR SPORTS*\n_Bulk Enquiry • ${e.id}_\n────────────────────\nHi *${e.name || 'there'}*,\n\nThank you for your custom sportswear enquiry with *Rishikar Sports*.\n\nPlease share your *size breakup* & *logo/design reference* here so we can send your best factory quote!\n\n_Team Rishikar Sports_`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    📲 WhatsApp {e.phone}
                  </a>
                )}
                {e.phone && <a className="btn btn--sm btn--ghost" href={`tel:+91${e.phone}`}>Call</a>}
                {e.email && <a className="btn btn--sm btn--ghost" href={`mailto:${e.email}`}>{e.email}</a>}
                <button className="btn btn--sm btn--ghost" style={{ marginLeft: 'auto', color: 'var(--sale)' }} onClick={() => { if (confirm('Delete this enquiry?')) db.deleteEnquiry(e.id) }}><Trash width={14} height={14} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

function Customers() {
  useDb()
  const { toast } = useStore()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('All') // 'All', 'Orders', 'Registered'
  const [syncing, setSyncing] = useState(false)

  // Auto-sync users on mount
  useEffect(() => {
    setSyncing(true)
    db.syncUsersFromServer().finally(() => setSyncing(false))
  }, [])

  const handleRefresh = async () => {
    setSyncing(true)
    try {
      const [u, o] = await Promise.all([
        db.syncUsersFromServer(),
        syncOrdersFromServer(),
      ])
      toast(`Refreshed: ${u?.length || 0} registered accounts, ${o?.length || 0} orders synced`)
    } catch (err) {
      toast('Sync failed: ' + err.message, { tone: 'error' })
    } finally {
      setSyncing(false)
    }
  }

  const rawUsers = db.getUsers()
  const orders = db.getOrders()

  // Build unified customer directory
  const customerMap = new Map()

  // 1. Add all registered accounts
  rawUsers.forEach((u) => {
    if (!u) return
    const email = (u.email || '').toLowerCase().trim()
    const phone = String(u.phone || '').replace(/\D/g, '').slice(-10)
    const key = email || (phone ? `phone:${phone}` : null)
    if (!key) return

    customerMap.set(key, {
      id: u.id || `usr_${key}`,
      name: u.name || 'Anonymous',
      email: email || '',
      phone: u.phone || '',
      city: u.city || u.addresses?.[0]?.city || '',
      state: u.state || u.addresses?.[0]?.state || '',
      address: u.address || u.addresses?.[0]?.address || '',
      createdAt: u.createdAt || null,
      isRegistered: true,
      orders: 0,
      spent: 0,
      lastOrder: null,
    })
  })

  // 2. Merge all customers from placed orders (guest checkouts + registered users)
  orders.forEach((o) => {
    const cust = o.customer || o.address || {}
    const email = (cust.email || o.email || '').toLowerCase().trim()
    const rawPhone = cust.phone || o.phone || ''
    const cleanPhone = String(rawPhone).replace(/\D/g, '').slice(-10)

    // Lookup matching customer
    let match = null
    if (email && customerMap.has(email)) {
      match = customerMap.get(email)
    } else if (cleanPhone && customerMap.has(`phone:${cleanPhone}`)) {
      match = customerMap.get(`phone:${cleanPhone}`)
    } else {
      for (const c of customerMap.values()) {
        if (email && c.email === email) { match = c; break }
        if (cleanPhone && c.phone && c.phone.replace(/\D/g, '').endsWith(cleanPhone)) { match = c; break }
      }
    }

    const orderTotal = Number(o.total || 0)
    const orderDate = o.placedAt || o.createdAt

    if (match) {
      match.orders = (match.orders || 0) + 1
      match.spent = (match.spent || 0) + orderTotal
      if (!match.phone && rawPhone) match.phone = rawPhone
      if ((!match.name || match.name === 'Anonymous' || match.name === 'Customer') && cust.name) {
        match.name = cust.name
      }
      if (!match.city && cust.city) match.city = cust.city
      if (!match.state && cust.state) match.state = cust.state
      if (!match.address && (cust.address || cust.line1)) match.address = cust.address || cust.line1
      if (!match.lastOrder || (orderDate && new Date(orderDate) > new Date(match.lastOrder))) {
        match.lastOrder = orderDate
      }
      if (!match.createdAt && orderDate) match.createdAt = orderDate
    } else {
      const primaryKey = email || (cleanPhone ? `phone:${cleanPhone}` : `ord_${o.id}`)
      customerMap.set(primaryKey, {
        id: `ord_${o.id}`,
        name: cust.name || 'Customer',
        email: email || '',
        phone: rawPhone || '',
        city: cust.city || '',
        state: cust.state || '',
        address: cust.address || cust.line1 || '',
        createdAt: orderDate || null,
        isRegistered: false,
        orders: 1,
        spent: orderTotal,
        lastOrder: orderDate,
      })
    }
  })

  // Convert to array and sort by spent descending
  const allCustomers = Array.from(customerMap.values()).sort((a, b) => (b.spent || 0) - (a.spent || 0) || (b.orders || 0) - (a.orders || 0))

  // Filter by tab
  const tabFiltered = allCustomers.filter((c) => {
    if (filter === 'Registered') return c.isRegistered
    if (filter === 'Orders') return c.orders > 0
    return true
  })

  // Filter by search query
  const rows = tabFiltered.filter((c) => {
    if (!q.trim()) return true
    const s = q.toLowerCase().trim()
    return (
      (c.name && c.name.toLowerCase().includes(s)) ||
      (c.email && c.email.toLowerCase().includes(s)) ||
      (c.phone && c.phone.includes(s)) ||
      (c.city && c.city.toLowerCase().includes(s)) ||
      (c.state && c.state.toLowerCase().includes(s))
    )
  })

  const handleDelete = (c) => {
    const identifier = c.email || c.name || c.phone
    if (confirm(`Remove customer record (${identifier})?`)) {
      if (c.email) {
        db.deleteUser(c.email)
      }
      toast(`Customer ${identifier} removed`)
    }
  }

  const exportExcel = () => {
    if (!rows.length) return toast('No customer rows to export', { tone: 'error' })
    const data = rows.map((c) => ({
      'Customer Name': c.name,
      'Email': c.email || '—',
      'Mobile Phone': c.phone || '—',
      'Account Type': c.isRegistered ? 'Registered Account' : 'Order Customer',
      'Total Orders': c.orders,
      'Total Spent (INR)': c.spent,
      'City': c.city || '—',
      'State': c.state || '—',
      'Full Address': c.address || '—',
      'Customer Since': c.createdAt ? fmtDate(c.createdAt) : '—',
      'Last Order Date': c.lastOrder ? fmtDate(c.lastOrder) : '—',
    }))
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Customers')
    XLSX.writeFile(wb, `Rishikar_Sports_Customers_${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast('Customer directory exported successfully!')
  }

  const orderCustomerCount = allCustomers.filter((c) => c.orders > 0).length
  const registeredCount = allCustomers.filter((c) => c.isRegistered).length

  return (
    <>
      <header className="admin__head">
        <div>
          <h1>Customers</h1>
          <p className="muted">
            {allCustomers.length} total {allCustomers.length === 1 ? 'customer' : 'customers'} · {orderCustomerCount} with orders · {registeredCount} registered {registeredCount === 1 ? 'account' : 'accounts'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn--outline btn--sm" onClick={handleRefresh} disabled={syncing}>
            {syncing ? 'Syncing…' : '↻ Refresh Customers'}
          </button>
          <button className="btn btn--outline btn--sm" onClick={exportExcel} disabled={!rows.length} title="Export customer directory to Excel">
            <Download width={14} height={14} /> Export Excel
          </button>
        </div>
      </header>

      <div className="atools">
        <div className="asearch">
          <Search />
          <input
            placeholder="Search by customer name, email, phone, city…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="tabs">
          <button className={cx('tab', filter === 'All' && 'active')} onClick={() => setFilter('All')}>
            All ({allCustomers.length})
          </button>
          <button className={cx('tab', filter === 'Orders' && 'active')} onClick={() => setFilter('Orders')}>
            With Orders ({orderCustomerCount})
          </button>
          <button className={cx('tab', filter === 'Registered' && 'active')} onClick={() => setFilter('Registered')}>
            Registered ({registeredCount})
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="acard">
          <p className="muted small" style={{ padding: '28px 0', textAlign: 'center' }}>
            {allCustomers.length === 0
              ? 'No customers yet. Placed orders and registered accounts will show up here.'
              : 'No customers match the current search or filter.'}
          </p>
        </div>
      ) : (
        <div className="acard" style={{ padding: 0 }}>
          <div className="atable-wrap">
            <table className="atable">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Customer Since</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id || u.email || u.phone}>
                    <td>
                      <div className="aprod">
                        <span className="avatar">{u.name?.[0]?.toUpperCase() || 'U'}</span>
                        <div>
                          <b>{u.name || 'Anonymous'}</b>
                          <div style={{ marginTop: 2, display: 'flex', gap: 4 }}>
                            {u.isRegistered ? (
                              <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#eff6ff', color: '#1d4ed8', fontWeight: 600 }}>Account</span>
                            ) : (
                              <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#f0fdf4', color: '#15803d', fontWeight: 600 }}>Order Guest</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      <div>{u.email || <span className="muted">No email</span>}</div>
                      <div className="muted">{u.phone || '—'}</div>
                    </td>
                    <td className="small">
                      {u.city ? (
                        <>
                          <b>{u.city}</b>
                          {u.state && <span className="muted">, {u.state}</span>}
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <b>{u.orders}</b>
                      {u.lastOrder && (
                        <div className="muted small" style={{ fontSize: 11 }}>
                          Last: {fmtDate(u.lastOrder)}
                        </div>
                      )}
                    </td>
                    <td><b>{formatPrice(u.spent || 0)}</b></td>
                    <td className="small">{u.createdAt ? fmtDate(u.createdAt) : '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {toWaPhone(u.phone) && (
                        <a
                          className="btn btn--sm btn--ghost"
                          style={{ color: '#15803d', marginRight: 4 }}
                          title="Message customer on WhatsApp"
                          href={`https://wa.me/${toWaPhone(u.phone)}?text=${encodeURIComponent(
                            `*RISHIKAR SPORTS*\n────────────────────\nHi *${u.name || 'there'}*,\n\nGreetings from *Rishikar Sports*! Let us know how we can assist you with your sportswear or custom team kit order today.\n\nShop: https://rishikarsports.com`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          📲
                        </a>
                      )}
                      <button
                        className="btn btn--sm btn--ghost"
                        style={{ color: 'var(--sale)' }}
                        title="Delete customer record"
                        onClick={() => handleDelete(u)}
                      >
                        <Trash width={14} height={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function Settings({ onSignOut }) {
  useDb()
  const { toast } = useStore()
  const nav = useNavigate()
  const [s, setS] = useState(db.getSettings())
  const [coupons, setCoupons] = useState(db.getCoupons())
  const [nc, setNc] = useState({ code: '', type: 'pct', value: 10, min: 999 })
  const [customFabrics, setCustomFabrics] = useState(() => db.getCustomizerFabrics())
  const [customPackages, setCustomPackages] = useState(() => db.getCustomizerPackages())
  const [homeTiles, setHomeTiles] = useState(() => db.getHomeShowcase().categoryTiles)
  const [homeManufacture, setHomeManufacture] = useState(() => db.getHomeShowcase().manufacture)
  const [homeUploading, setHomeUploading] = useState('')
  const [wa, setWa] = useState(() => ({
    enabled: false,
    provider: 'greenapi',
    adminPhone: s.phoneIntl || s.phone || '',
    greenApiUrl: 'https://api.green-api.com',
    greenIdInstance: '',
    greenApiToken: '',
    callmebotApiKey: '',
    metaPhoneNumberId: '',
    metaToken: '',
    webhookUrl: '',
    notifyOnOrder: true,
    notifyOnStatus: true,
    notifyOnEnquiry: true,
    ...(s.whatsapp || {}),
  }))
  const [waTestPhone, setWaTestPhone] = useState(() => s.whatsapp?.adminPhone || s.phoneIntl || s.phone || '')
  const [waTesting, setWaTesting] = useState(false)
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res?.success && res.data) {
          const merged = db.saveSettings(res.data, { sync: false })
          setS(merged)
          if (merged.customizerFabrics) setCustomFabrics(merged.customizerFabrics)
          if (merged.customizerPackages) setCustomPackages(merged.customizerPackages)
          if (Array.isArray(merged.homeCategoryTiles) && merged.homeCategoryTiles.length) setHomeTiles(merged.homeCategoryTiles)
          if (Array.isArray(merged.homeManufacture) && merged.homeManufacture.length) setHomeManufacture(merged.homeManufacture)
          if (merged.whatsapp) {
            setWa((prev) => ({ ...prev, ...merged.whatsapp }))
            if (merged.whatsapp.adminPhone) setWaTestPhone(merged.whatsapp.adminPhone)
          }
        }
      })
      .catch(() => {})
    api.getCoupons()
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setCoupons(db.saveCoupons(res.data, { sync: false }))
        }
      })
      .catch(() => {})
  }, [])

  const saveShop = (e) => {
    e.preventDefault()
    db.saveSettings({ ...s, moq: +s.moq, freeShipAbove: +s.freeShipAbove, shippingFee: +s.shippingFee, codFee: +s.codFee })
    toast('Settings saved — refresh the store to see them')
  }

  const saveCustomizerPricing = (e) => {
    e.preventDefault()
    db.saveSettings({ customizerFabrics, customizerPackages })
    toast('✅ Customizer fabric rates and kit package prices saved!')
  }

  const saveHomeShowcase = (e) => {
    e.preventDefault()
    db.saveSettings({ homeCategoryTiles: homeTiles, homeManufacture })
    toast('✅ Home page showcase images saved & live!')
  }

  const handleHomeImgUpload = async (section, idx, file) => {
    if (!file) return
    const key = `${section}-${idx}`
    setHomeUploading(key)
    try {
      const res = await api.uploadImage(file)
      if (res?.url) {
        if (section === 'tiles') {
          setHomeTiles((prev) => prev.map((it, i) => (i === idx ? { ...it, img: res.url } : it)))
        } else {
          setHomeManufacture((prev) => prev.map((it, i) => (i === idx ? { ...it, img: res.url } : it)))
        }
        toast('Photo uploaded! Click "Save Home Images" to publish.')
      }
    } catch (err) {
      toast('Upload failed: ' + err.message, { tone: 'error' })
    } finally {
      setHomeUploading('')
    }
  }

  const saveWhatsApp = (e) => {
    e.preventDefault()
    db.saveSettings({ whatsapp: wa })
    toast('✅ WhatsApp notification settings saved!')
  }

  const handleTestWhatsApp = async () => {
    const phone = waTestPhone || wa.adminPhone
    if (!phone) return toast('Enter a WhatsApp number to test', { tone: 'error' })
    setWaTesting(true)
    try {
      const res = await api.testWhatsApp({
        phone,
        provider: wa.provider,
        adminPhone: wa.adminPhone || phone,
        greenApiUrl: wa.greenApiUrl,
        greenIdInstance: wa.greenIdInstance,
        greenApiToken: wa.greenApiToken,
        callmebotApiKey: wa.callmebotApiKey,
        metaPhoneNumberId: wa.metaPhoneNumberId,
        metaToken: wa.metaToken,
        webhookUrl: wa.webhookUrl,
      })
      toast(res?.message || 'Test WhatsApp message sent!')
    } catch (err) {
      toast('WhatsApp test failed: ' + err.message, { tone: 'error' })
    } finally {
      setWaTesting(false)
    }
  }

  const addCoupon = (e) => {
    e.preventDefault()
    const code = nc.code.trim().toUpperCase()
    if (!code) return
    const label = nc.type === 'pct' ? `${nc.value}% off on orders above ₹${nc.min}` : `₹${nc.value} off on orders above ₹${nc.min}`
    const next = { ...coupons, [code]: { type: nc.type, value: +nc.value, min: +nc.min, label } }
    setCoupons(next); db.saveCoupons(next); setNc({ code: '', type: 'pct', value: 10, min: 999 })
    toast(`Coupon ${code} added`)
  }
  const delCoupon = (code) => {
    const next = { ...coupons }; delete next[code]
    setCoupons(next); db.saveCoupons(next); toast(`Coupon ${code} removed`)
  }

  return (
    <>
      <header className="admin__head">
        <div><h1>Settings</h1><p className="muted">Business details, shipping rules, customizer rates and coupons</p></div>
      </header>

      <div className="admin__grid">
        <form className="acard" onSubmit={saveShop}>
          <h3>Business details</h3>
          <div className="form-grid">
            <div className="field"><label>Phone</label><input className="input" value={s.phone} onChange={set('phone')} /></div>
            <div className="field"><label>WhatsApp (with +91)</label><input className="input" value={s.phoneIntl} onChange={set('phoneIntl')} /></div>
            <div className="field span-2"><label>Email</label><input className="input" value={s.email} onChange={set('email')} /></div>
            <div className="field span-2"><label>Address</label><textarea className="textarea" style={{ minHeight: 70 }} value={s.address} onChange={set('address')} /></div>
            <div className="field"><label>Working hours</label><input className="input" value={s.hours} onChange={set('hours')} /></div>
            <div className="field"><label>Minimum order (pieces)</label><input className="input" type="number" value={s.moq} onChange={set('moq')} /></div>
          </div>
          <h3 style={{ marginTop: 22 }}>Shipping & payment</h3>
          <div className="form-grid">
            <div className="field"><label>Free shipping above (₹)</label><input className="input" type="number" value={s.freeShipAbove} onChange={set('freeShipAbove')} /></div>
            <div className="field"><label>Shipping fee (₹)</label><input className="input" type="number" value={s.shippingFee} onChange={set('shippingFee')} /></div>
            <div className="field"><label>COD handling fee (₹)</label><input className="input" type="number" value={s.codFee} onChange={set('codFee')} /></div>
            <div className="field"><label>Admin PIN</label><input className="input" value={s.adminPin} onChange={set('adminPin')} /></div>
          </div>
          <button className="btn btn--primary" style={{ marginTop: 16 }}>Save settings</button>
        </form>

        <div>
          <section className="acard">
            <h3>Coupons</h3>
            <ul className="alist alist--plain">
              {Object.entries(coupons).map(([code, c]) => (
                <li key={code}>
                  <div><b>{code}</b><span>{c.label}</span></div>
                  <button className="icon-btn" style={{ width: 34, height: 34, color: 'var(--sale)' }} onClick={() => delCoupon(code)} aria-label="Remove"><Trash /></button>
                </li>
              ))}
            </ul>
            <form className="form-grid" style={{ marginTop: 14 }} onSubmit={addCoupon}>
              <div className="field"><label>Code</label><input className="input" value={nc.code} onChange={(e) => setNc({ ...nc, code: e.target.value.toUpperCase() })} placeholder="TEAM20" /></div>
              <div className="field"><label>Type</label><select className="select" value={nc.type} onChange={(e) => setNc({ ...nc, type: e.target.value })}><option value="pct">% off</option><option value="flat">₹ off</option></select></div>
              <div className="field"><label>Value</label><input className="input" type="number" value={nc.value} onChange={(e) => setNc({ ...nc, value: e.target.value })} /></div>
              <div className="field"><label>Min order (₹)</label><input className="input" type="number" value={nc.min} onChange={(e) => setNc({ ...nc, min: e.target.value })} /></div>
              <div className="span-2"><button className="btn btn--outline btn--sm"><Plus width={14} height={14} /> Add coupon</button></div>
            </form>
          </section>

          <section className="acard" style={{ marginTop: 16 }}>
            <h3>Danger zone</h3>
            <p className="muted small">Restore the catalogue that ships with the site. Orders and customers are not touched.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn btn--sm btn--outline" onClick={() => { if (confirm('Reset all products to the original catalogue?')) { db.resetProducts(); toast('Catalogue reset') } }}>Reset catalogue</button>
              <button className="btn btn--sm btn--ghost" onClick={() => { db.signOutAdmin(); onSignOut(); nav('/admin') }}><LogOut width={14} height={14} /> Log out</button>
            </div>
          </section>
        </div>
      </div>

      {/* ── Custom Team Kit Studio Pricing Management ── */}
      <form className="acard" style={{ marginTop: 20 }} onSubmit={saveCustomizerPricing}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              🎽 Custom Team Kit Studio Rates & Pricing
            </h3>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              Control live base rates and kit upgrade prices for the 3D Jersey Customizer Studio (/custom).
            </p>
          </div>
          <button className="btn btn--primary"><Check width={14} height={14} /> Save Customizer Rates</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {/* Fabric Base Rates */}
          <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 16, background: '#fafafa' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: '#0e2140' }}>
              1. Sportswear Fabric Base Rates (₹ / piece)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {customFabrics.map((f, idx) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{f.name}</div>
                    <div className="small muted">{f.gsm} · {f.tag}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#475569' }}>₹</span>
                    <input
                      type="number"
                      className="input input--sm"
                      style={{ width: 85, fontWeight: 700, fontSize: 13, textAlign: 'right' }}
                      value={f.baseRate}
                      onChange={(e) => {
                        const updated = [...customFabrics]
                        updated[idx] = { ...updated[idx], baseRate: Number(e.target.value) || 0 }
                        setCustomFabrics(updated)
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kit Package Upgrade Add-on Rates */}
          <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 16, background: '#fafafa' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: '#0e2140' }}>
              2. Kit Package Add-on Rates (+₹ / piece)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {customPackages.map((pkg, idx) => (
                <div key={pkg.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{pkg.name}</div>
                    <div className="small muted">{pkg.desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#475569' }}>+₹</span>
                    <input
                      type="number"
                      className="input input--sm"
                      style={{ width: 85, fontWeight: 700, fontSize: 13, textAlign: 'right' }}
                      value={pkg.extraPrice}
                      onChange={(e) => {
                        const updated = [...customPackages]
                        updated[idx] = { ...updated[idx], extraPrice: Number(e.target.value) || 0 }
                        setCustomPackages(updated)
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>

      {/* ── WhatsApp Notifications (Free Test API & Live API) ── */}
      <form className="acard" style={{ marginTop: 20 }} onSubmit={saveWhatsApp}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              📲 WhatsApp Notifications (Free Testing & Live API)
            </h3>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              Auto-send WhatsApp alerts on new orders, status updates (Packed/Shipped/Delivered), and bulk enquiries.
            </p>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer', background: wa.enabled ? '#f0fdf4' : '#f8fafc', border: `1px solid ${wa.enabled ? '#86efac' : '#e2e8f0'}`, padding: '6px 12px', borderRadius: 8, color: wa.enabled ? '#15803d' : '#475569' }}>
            <input
              type="checkbox"
              checked={Boolean(wa.enabled)}
              onChange={(e) => setWa({ ...wa, enabled: e.target.checked })}
            />
            {wa.enabled ? 'Automation Enabled' : 'Enable Automation'}
          </label>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>WhatsApp API Provider</label>
            <select className="select" value={wa.provider} onChange={(e) => setWa({ ...wa, provider: e.target.value })}>
              <option value="greenapi">Green-API (Free Developer Plan — Customer ko bhi msg jayega!)</option>
              <option value="callmebot">CallMeBot (Free Admin Test Bot)</option>
              <option value="meta">Meta WhatsApp Cloud API (Official — 1,000 Free/mo)</option>
              <option value="webhook">Custom Webhook (AiSensy / Interakt / WATI / n8n)</option>
            </select>
          </div>
          <div className="field">
            <label>Admin Alert WhatsApp Number (with 91)</label>
            <input
              className="input"
              placeholder="e.g. 916299094402"
              value={wa.adminPhone}
              onChange={(e) => setWa({ ...wa, adminPhone: e.target.value })}
            />
          </div>

          {wa.provider === 'greenapi' && (
            <>
              <div className="field">
                <label>Green-API idInstance</label>
                <input
                  className="input"
                  placeholder="e.g. 7103123456"
                  value={wa.greenIdInstance || ''}
                  onChange={(e) => setWa({ ...wa, greenIdInstance: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Green-API apiTokenInstance</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Paste apiTokenInstance..."
                  value={wa.greenApiToken || ''}
                  onChange={(e) => setWa({ ...wa, greenApiToken: e.target.value })}
                />
              </div>
              <div className="field span-2">
                <label>Green-API Host URL (default: https://api.green-api.com)</label>
                <input
                  className="input"
                  placeholder="https://api.green-api.com"
                  value={wa.greenApiUrl || 'https://api.green-api.com'}
                  onChange={(e) => setWa({ ...wa, greenApiUrl: e.target.value })}
                />
              </div>
              <div className="span-2" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#166534' }}>
                <b>Free Green-API Setup (2 Minutes — Customer ko direct msg jayega!):</b>
                <ol style={{ margin: '6px 0 0 18px', padding: 0, lineHeight: 1.6 }}>
                  <li><b>green-api.com</b> par free account banayein aur <b>Create Instance → Developer (Free)</b> select karein.</li>
                  <li>Apne phone ke WhatsApp (<i>Linked Devices</i>) se wahan dikhne wala <b>QR Code scan</b> karein.</li>
                  <li>Wahan se <b>idInstance</b>, <b>apiTokenInstance</b> aur <b>apiUrl</b> copy karke upar paste karein, <b>Enable Automation</b> tick karein aur Save dabayein!</li>
                </ol>
              </div>
            </>
          )}

          {wa.provider === 'callmebot' && (
            <>
              <div className="field span-2">
                <label>CallMeBot API Key (Free)</label>
                <input
                  className="input"
                  placeholder="Enter your CallMeBot API key (e.g. 1234567)"
                  value={wa.callmebotApiKey}
                  onChange={(e) => setWa({ ...wa, callmebotApiKey: e.target.value })}
                />
              </div>
              <div className="span-2" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#166534' }}>
                <b>Free CallMeBot Setup (1 Minute):</b>
                <ol style={{ margin: '6px 0 0 18px', padding: 0, lineHeight: 1.6 }}>
                  <li>Save <b>+34 644 71 81 99</b> (CallMeBot) in your phone contacts.</li>
                  <li>Send this exact message on WhatsApp to that number: <code>I allow callmebot to send me messages</code></li>
                  <li>Within 30 seconds, CallMeBot replies with your free <b>apikey</b>. Paste it above &amp; click Save!</li>
                  <li><i>Note: Free CallMeBot sends all order/enquiry test alerts to your own registered number above. Customer ke number par automatic bhejne ke liye baad me Meta Cloud API ya Webhook choose karein.</i></li>
                </ol>
              </div>
            </>
          )}

          {wa.provider === 'meta' && (
            <>
              <div className="field">
                <label>Meta Phone Number ID</label>
                <input
                  className="input"
                  placeholder="e.g. 109876543210123"
                  value={wa.metaPhoneNumberId}
                  onChange={(e) => setWa({ ...wa, metaPhoneNumberId: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Meta Permanent Access Token</label>
                <input
                  className="input"
                  type="password"
                  placeholder="EAAxxxxxxxx..."
                  value={wa.metaToken}
                  onChange={(e) => setWa({ ...wa, metaToken: e.target.value })}
                />
              </div>
            </>
          )}

          {wa.provider === 'webhook' && (
            <div className="field span-2">
              <label>Webhook Endpoint URL (POST JSON)</label>
              <input
                className="input"
                placeholder="https://api.aisensy.com/... or https://your-webhook-url"
                value={wa.webhookUrl}
                onChange={(e) => setWa({ ...wa, webhookUrl: e.target.value })}
              />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 14, fontSize: 13 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={wa.notifyOnOrder} onChange={(e) => setWa({ ...wa, notifyOnOrder: e.target.checked })} />
            New Order Confirmation
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={wa.notifyOnStatus} onChange={(e) => setWa({ ...wa, notifyOnStatus: e.target.checked })} />
            Order Status &amp; Tracking Updates
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={wa.notifyOnEnquiry} onChange={(e) => setWa({ ...wa, notifyOnEnquiry: e.target.checked })} />
            Bulk Enquiry Alerts
          </label>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--line)', paddingTop: 14 }}>
          <button type="submit" className="btn btn--primary"><Check width={14} height={14} /> Save WhatsApp Settings</button>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <input
              className="input input--sm"
              style={{ width: 170 }}
              placeholder="Test phone (e.g. 916299094402)"
              value={waTestPhone}
              onChange={(e) => setWaTestPhone(e.target.value)}
            />
            <button type="button" className="btn btn--outline btn--sm" onClick={handleTestWhatsApp} disabled={waTesting}>
              {waTesting ? 'Sending…' : '📲 Send Test WhatsApp'}
            </button>
          </div>
        </div>
      </form>

      {/* ── Home Page Showcase Images Management ── */}
      <form className="acard" style={{ marginTop: 20 }} onSubmit={saveHomeShowcase}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              🖼️ Home Page Category &amp; Manufacture Images
            </h3>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              Change photos, titles, or subtitles for "Sportswear, made to order" &amp; "We manufacture" sections on the Home page.
            </p>
          </div>
          <button type="submit" className="btn btn--primary"><Check width={14} height={14} /> Save Home Images</button>
        </div>

        <h4 style={{ margin: '0 0 10px', fontSize: 14, color: '#0e2140' }}>1. Sportswear, Made to Order (Bento Grid — 4 Cards)</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 20 }}>
          {homeTiles.map((t, idx) => (
            <div key={t.slug || idx} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={t.img} alt={t.name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <input
                    className="input input--sm"
                    style={{ fontWeight: 700, marginBottom: 4 }}
                    value={t.name}
                    onChange={(e) => setHomeTiles((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))}
                    placeholder="Title"
                  />
                  <input
                    className="input input--sm"
                    style={{ fontSize: 11 }}
                    value={t.sub}
                    onChange={(e) => setHomeTiles((prev) => prev.map((it, i) => (i === idx ? { ...it, sub: e.target.value } : it)))}
                    placeholder="Subtitle"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  className="input input--sm"
                  style={{ flex: 1, fontSize: 11 }}
                  value={t.img}
                  onChange={(e) => setHomeTiles((prev) => prev.map((it, i) => (i === idx ? { ...it, img: e.target.value } : it)))}
                  placeholder="Image URL"
                />
                <label className="btn btn--outline btn--sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <Upload width={12} height={12} /> {homeUploading === `tiles-${idx}` ? 'Uploading…' : 'Upload'}
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { handleHomeImgUpload('tiles', idx, e.target.files?.[0]); e.target.value = '' }} />
                </label>
              </div>
            </div>
          ))}
        </div>

        <h4 style={{ margin: '0 0 10px', fontSize: 14, color: '#0e2140' }}>2. We Manufacture (5 Cards)</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {homeManufacture.map((m, idx) => (
            <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={m.img} alt={m.name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <input
                    className="input input--sm"
                    style={{ fontWeight: 700, marginBottom: 4 }}
                    value={m.name}
                    onChange={(e) => setHomeManufacture((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))}
                    placeholder="Title"
                  />
                  <input
                    className="input input--sm"
                    style={{ fontSize: 11 }}
                    value={m.sub}
                    onChange={(e) => setHomeManufacture((prev) => prev.map((it, i) => (i === idx ? { ...it, sub: e.target.value } : it)))}
                    placeholder="Subtitle"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  className="input input--sm"
                  style={{ flex: 1, fontSize: 11 }}
                  value={m.img}
                  onChange={(e) => setHomeManufacture((prev) => prev.map((it, i) => (i === idx ? { ...it, img: e.target.value } : it)))}
                  placeholder="Image URL"
                />
                <label className="btn btn--outline btn--sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <Upload width={12} height={12} /> {homeUploading === `mfg-${idx}` ? 'Uploading…' : 'Upload'}
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { handleHomeImgUpload('mfg', idx, e.target.files?.[0]); e.target.value = '' }} />
                </label>
              </div>
            </div>
          ))}
        </div>
      </form>
    </>
  )
}
