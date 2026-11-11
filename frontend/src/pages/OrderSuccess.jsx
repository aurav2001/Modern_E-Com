import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { api } from '../lib/api'
import { formatPrice, deliveryDate, formatPaymentLabel, normalizeOrder, cx } from '../lib/utils'
import { openOrderInvoice } from '../lib/invoice'
import { Check, Printer, Refresh, Truck } from '../components/Icons'

const STAGES = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered']

export default function OrderSuccess() {
  const { id } = useParams()
  const { state } = useLocation()
  const { orders, user, settings, toast } = useStore()
  const localMatch = orders.find((o) => o.id === id)
  const [remoteOrder, setRemoteOrder] = useState(null)
  const [loading, setLoading] = useState(!localMatch)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let alive = true
    const phone = localMatch?.address?.phone || localMatch?.customer?.phone
    api.getOrder(id, phone)
      .then((res) => {
        if (alive && res?.success && res.data) {
          setRemoteOrder(normalizeOrder(res.data))
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [id, localMatch?.address?.phone, localMatch?.customer?.phone])

  const baseOrder = localMatch ? normalizeOrder(localMatch) : null
  const order = remoteOrder
    ? normalizeOrder({ ...(baseOrder || {}), ...remoteOrder, address: remoteOrder.address?.line1 ? remoteOrder.address : (baseOrder?.address || remoteOrder.address) })
    : baseOrder

  const handleRefreshStatus = async () => {
    setRefreshing(true)
    try {
      const phone = order?.address?.phone || order?.customer?.phone
      const res = await api.getOrder(id, phone)
      if (res?.success && res.data) {
        setRemoteOrder(normalizeOrder(res.data))
        toast('Order status updated')
      }
    } catch {
      toast('Could not refresh status right now', { tone: 'error' })
    } finally {
      setRefreshing(false)
    }
  }

  if (loading) {
    return (
      <div className="container success">
        <h1>Loading order details…</h1>
        <p className="muted">Fetching confirmation for #{id}</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container success">
        <h1>Order not found</h1>
        <p className="muted">We could not find an order with ID {id} on this device.</p>
        <div className="success__actions"><Link to="/account/orders" className="btn btn--primary">My orders</Link><Link to="/shop" className="btn btn--ghost">Continue shopping</Link></div>
      </div>
    )
  }

  const firstName = (order.address?.name || 'Customer').split(' ')[0]
  const addrParts = [order.address?.line1, order.address?.line2].filter(Boolean).join(', ')
  const cityStatePin = [order.address?.city, order.address?.state].filter(Boolean).join(', ') + (order.address?.pincode ? ` – ${order.address.pincode}` : '')
  const rzpPaymentId = order.paymentDetails?.razorpay_payment_id
  const isFresh = Boolean(state?.fresh)
  const stageIdx = Math.max(0, STAGES.indexOf(order.status || 'Placed'))
  const isCancelled = order.status === 'Cancelled'

  const subtotal = order.subtotal !== undefined
    ? Number(order.subtotal)
    : order.items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0)
  const discount = Number(order.discount || 0)
  const shipping = Number(order.shipping ?? order.shippingFee ?? 0)
  const codFee = Number(order.codFee || 0)
  const total = order.total !== undefined ? Number(order.total) : Math.max(0, subtotal - discount) + shipping + codFee
  const placedDate = new Date(order.placedAt || order.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  const handlePrintInvoice = () => {
    const opened = openOrderInvoice(order, settings)
    if (!opened) toast('Please allow pop-ups to view or print your invoice', { tone: 'error' })
  }

  return (
    <div className="container success">
      <div className="success__icon"><Check /></div>
      <span className="eyebrow">{isFresh ? 'Order confirmed' : `Order Details · ${placedDate}`}</span>
      <h1>{isFresh ? `Thank you, ${firstName}!` : `Order #${order.id}`}</h1>
      <p className="muted">
        {isFresh ? `Your order #${order.id} is placed.` : `Status: ${order.status || 'Placed'}.`}
        {order.email ? ` Confirmation sent to ${order.email}.` : ''}
      </p>

      <div className="success__box">
        <div className="success__grid">
          <div><b>Order ID</b>#{order.id}</div>
          <div>
            <b>Payment</b>
            {formatPaymentLabel(order)}
            {order.paymentStatus && (
              <span
                style={{
                  marginLeft: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  color: order.paymentStatus === 'Paid' ? '#16a34a' : '#d97706',
                  background: order.paymentStatus === 'Paid' ? '#dcfce7' : '#fef3c7',
                  padding: '1px 6px',
                  borderRadius: 4,
                }}
              >
                {order.paymentStatus}
              </span>
            )}
          </div>
          <div><b>Total</b>{formatPrice(total)}</div>
          <div><b>Expected by</b>{order?.expectedDelivery || deliveryDate(5)}</div>
        </div>

        {rzpPaymentId && (
          <div style={{ fontSize: 12, color: '#166534', background: '#f0fdf4', padding: '8px 12px', borderRadius: 6, marginBottom: 14, border: '1px solid #bbf7d0' }}>
            <b>Razorpay Payment ID:</b> <code style={{ fontFamily: 'monospace' }}>{rzpPaymentId}</code>
          </div>
        )}

        {/* Live Tracking Stages */}
        <div style={{ margin: '14px 0 18px', border: '1px solid var(--line)', borderRadius: 8, padding: '12px 14px', background: '#fafafa' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <b style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>
              Order Progress
            </b>
            <span className="status" style={isCancelled ? { background: 'var(--sale-soft)', color: 'var(--sale)' } : undefined}>
              {order.status || 'Placed'}
            </span>
          </div>
          {!isCancelled && (
            <div className="track" style={{ padding: 0, border: 0 }}>
              {STAGES.map((s, i) => <span key={s} className={cx(i <= stageIdx && 'done')}><i />{s}</span>)}
            </div>
          )}
          {order.courier && (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, flexWrap: 'wrap' }}>
              <Truck width={15} height={15} />
              <span>Shipped via <b>{order.courier}</b></span>
              {order.trackingNumber && <span>· AWB: <code>{order.trackingNumber}</code></span>}
              {order.trackingNumber && (
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(order.courier + ' tracking ' + order.trackingNumber)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: 'var(--orange)' }}
                >
                  Track Package →
                </a>
              )}
            </div>
          )}
        </div>

        {/* Items */}
        <div className="mini-lines" style={{ maxHeight: 'none' }}>
          {order.items.map((l) => (
            <div className="mini-line" key={l.key}>
              <img src={l.image || '/products/jersey.png'} alt="" />
              <div>
                <b>{l.name}</b>
                <span>{[l.color, l.size?.replace('UK-', 'UK '), l.fabric].filter(Boolean).join(' · ')} · Qty {l.qty}</span>
              </div>
              <b>{l.price !== undefined ? formatPrice(Number(l.price) * (Number(l.qty) || 1)) : '—'}</b>
            </div>
          ))}
        </div>

        {/* Price Breakdown */}
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }}>
          <div className="summary-row"><span>Items Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          {discount > 0 && (
            <div className="summary-row">
              <span>Discount{order.coupon ? ` (${order.coupon})` : ''}</span>
              <span className="green">−{formatPrice(discount)}</span>
            </div>
          )}
          <div className="summary-row"><span>Shipping</span><span className={shipping === 0 ? 'green' : ''}>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
          {codFee > 0 && <div className="summary-row"><span>COD Handling Fee</span><span>{formatPrice(codFee)}</span></div>}
          <div className="summary-row total"><span>Grand Total</span><span>{formatPrice(total)}</span></div>
        </div>

        {/* Shipping Address */}
        {(order.address?.name || addrParts || cityStatePin) && (
          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14, marginTop: 12, fontSize: 14 }}>
            <b>Delivering to</b><br />
            <span className="muted">
              {[order.address?.name, addrParts, cityStatePin, order.address?.phone].filter(Boolean).join(' · ')}
            </span>
          </div>
        )}

        {/* Order Activity Timeline */}
        {Array.isArray(order.timeline) && order.timeline.length > 0 && (
          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14, marginTop: 14 }}>
            <b style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>Order Activity</b>
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              {order.timeline.map((ev, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, color: '#475569' }}>
                  <span><b>{ev.title}:</b> {ev.desc}</span>
                  <span style={{ whiteSpace: 'nowrap', color: '#94a3b8' }}>
                    {ev.time ? new Date(ev.time).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="success__actions">
        <button type="button" className="btn btn--primary" onClick={handlePrintInvoice}>
          <Printer width={16} height={16} /> Download / Print Invoice
        </button>
        {user ? (
          <Link to="/account/orders" className="btn btn--outline">My Orders</Link>
        ) : (
          <button type="button" className="btn btn--outline" onClick={handleRefreshStatus} disabled={refreshing}>
            <Refresh width={15} height={15} /> {refreshing ? 'Refreshing…' : 'Refresh Live Status'}
          </button>
        )}
        <Link to="/shop" className="btn btn--ghost">Continue shopping</Link>
      </div>
    </div>
  )
}
