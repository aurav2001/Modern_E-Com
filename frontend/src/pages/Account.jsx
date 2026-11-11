import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { api } from '../lib/api'
import { formatPrice, cx, deliveryDate, formatPaymentLabel, normalizeOrder } from '../lib/utils'
import { openOrderInvoice } from '../lib/invoice'
import { Crumbs } from '../components/Shared'
import ProductCard from '../components/ProductCard'
import { PRODUCTS } from '../lib/catalog'
import { Package, User, MapPin, Heart, LogOut, Trash, Printer, Eye } from '../components/Icons'

const STAGES = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered']
const CANCELLED = 'Cancelled'

const stageIndex = (o) => {
  const i = STAGES.indexOf(o.status)
  if (i >= 0) return i
  return 0
}

export default function Account() {
  const { user, logout, orders, addresses, removeAddress, updateUser, toast, wishlist } = useStore()
  const { tab = 'dashboard' } = useParams()
  const nav = useNavigate()
  const [serverOrders, setServerOrders] = useState([])

  useEffect(() => {
    if (!user) return
    const token = localStorage.getItem('rs.auth_token')
    if (!token) return
    api.getOrders()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setServerOrders(res.data.map(normalizeOrder))
        }
      })
      .catch(() => {})
  }, [user])

  if (!user) return <Navigate to={`/login?next=/account${tab !== 'dashboard' ? '/' + tab : ''}`} replace />

  const mergedMap = new Map()
  orders.map(normalizeOrder).forEach((o) => mergedMap.set(o.id, o))
  serverOrders.forEach((o) => mergedMap.set(o.id, { ...(mergedMap.get(o.id) || {}), ...o }))
  const myOrders = Array.from(mergedMap.values())
    .filter((o) => !o.email || o.email.toLowerCase() === user.email.toLowerCase())
    .sort((a, b) => (b.placedAt || 0) - (a.placedAt || 0))
  const wishItems = wishlist.map((s) => PRODUCTS.find((p) => p.slug === s)).filter(Boolean)

  return (
    <div className="container">
      <div className="page-head">
        <Crumbs items={[{ label: 'My account' }]} />
        <h1>My account</h1>
      </div>
      <div className="account">
        <nav className="account__nav">
          <NavLink to="/account" end><User /> Overview</NavLink>
          <NavLink to="/account/orders"><Package /> Orders {myOrders.length > 0 && `(${myOrders.length})`}</NavLink>
          <NavLink to="/account/addresses"><MapPin /> Addresses</NavLink>
          <NavLink to="/wishlist"><Heart /> Wishlist {wishlist.length > 0 && `(${wishlist.length})`}</NavLink>
          <a href="#" onClick={(e) => { e.preventDefault(); logout(); nav('/') }}><LogOut /> Log out</a>
        </nav>
        <div>
          {tab === 'dashboard' && (
            <>
              <div className="account__hello">
                <span className="avatar">{user.name[0]}</span>
                <div><b>{user.name}</b><span>{user.email} · {user.phone}</span></div>
              </div>
              <div className="values" style={{ marginBottom: 28 }}>
                <Link to="/account/orders" className="value"><Package /><b>{myOrders.length} order{myOrders.length === 1 ? '' : 's'}</b><p>View history and track deliveries</p></Link>
                <Link to="/account/addresses" className="value"><MapPin /><b>{addresses.length} address{addresses.length === 1 ? '' : 'es'}</b><p>Manage delivery addresses</p></Link>
                <Link to="/wishlist" className="value"><Heart /><b>{wishlist.length} saved</b><p>Items in your wishlist</p></Link>
              </div>
              <Profile user={user} updateUser={updateUser} toast={toast} />
              {myOrders.length > 0 && <><h3 style={{ margin: '28px 0 14px' }}>Latest order</h3><OrderCard o={myOrders[0]} /></>}
            </>
          )}
          {tab === 'orders' && (
            myOrders.length === 0 ? (
              <div className="empty"><h3>No orders yet</h3><p>When you place an order it will show up here with live tracking.</p><Link to="/shop" className="btn btn--primary" style={{ marginTop: 16 }}>Start shopping</Link></div>
            ) : myOrders.map((o) => <OrderCard key={o.id} o={o} />)
          )}
          {tab === 'addresses' && (
            addresses.length === 0 ? (
              <div className="empty"><h3>No saved addresses</h3><p>Addresses you add at checkout are saved here for next time.</p></div>
            ) : (
              <div className="addr-list">
                {addresses.map((a) => (
                  <div key={a.id} className="addr" style={{ gridTemplateColumns: '1fr auto', cursor: 'default' }}>
                    <div>
                      <b>{a.name} <span className="badge" style={{ background: 'var(--bg-2)', marginLeft: 6 }}>{a.type}</span></b>
                      <span>{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} – {a.pincode}</span><br /><span>{a.phone}</span>
                    </div>
                    <button className="icon-btn" onClick={() => removeAddress(a.id)} aria-label="Remove"><Trash /></button>
                  </div>
                ))}
              </div>
            )
          )}
          {tab === 'wishlist' && (
            wishItems.length === 0 ? <div className="empty"><h3>Your wishlist is empty</h3></div> : <div className="grid grid--3">{wishItems.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
          )}
        </div>
      </div>
    </div>
  )
}

function Profile({ user, updateUser, toast }) {
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' })
  return (
    <form className="block" onSubmit={(e) => { e.preventDefault(); updateUser(f); toast('Profile updated') }}>
      <h3>Profile</h3>
      <div className="form-grid">
        <div className="field"><label>Full name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
        <div className="field"><label>Mobile</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></div>
        <div className="field span-2"><label>Email</label><input className="input" value={user.email} disabled /></div>
        <div><button className="btn btn--primary">Save changes</button></div>
      </div>
    </form>
  )
}

export function OrderCard({ o }) {
  const { settings, toast } = useStore()
  const idx = stageIndex(o)
  return (
    <div className="order">
      <div className="order__head">
        <div><b>Order</b>#{o.id}</div>
        <div><b>Placed</b>{new Date(o.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
        <div>
          <b>Total</b>{formatPrice(o.total)} · {formatPaymentLabel(o)}
          {o.paymentStatus === 'Paid' && (
            <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: '#16a34a', background: '#dcfce7', padding: '1px 6px', borderRadius: 4 }}>Paid</span>
          )}
        </div>
        <div><b>Deliver to</b>{o.address?.name}, {o.address?.city}</div>
        <span className="status" style={o.status === CANCELLED ? { background: 'var(--sale-soft)', color: 'var(--sale)' } : undefined}>{o.status === CANCELLED ? CANCELLED : STAGES[idx]}</span>
      </div>
      <div className="order__items">
        {o.items.map((l) => (
          <div className="mini-line" key={l.key}>
            <Link to={`/product/${l.slug}`}><img src={l.image} alt="" /></Link>
            <div><b>{l.name}</b><span>{[l.color, l.size?.replace('UK-', 'UK '), l.fabric].filter(Boolean).join(' · ')} · Qty {l.qty}</span></div>
            <b>{formatPrice(l.price * l.qty)}</b>
          </div>
        ))}
      </div>
      <div className="track">
        {STAGES.map((s, i) => <span key={s} className={cx(i <= idx && 'done')}><i />{s}</span>)}
      </div>
      {idx < STAGES.length - 1 && (
        <div style={{ padding: '0 18px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <p className="small muted">Expected delivery by <b>{o.expectedDelivery || deliveryDate(5)}</b>.</p>
          {o.courier && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--line)', flexWrap: 'wrap' }}>
              <span>🚚 Shipped via: <b>{o.courier}</b></span>
              {o.trackingNumber && <span>· AWB: <code style={{ background: 'rgba(0,0,0,0.06)', padding: '2px 6px', borderRadius: '4px' }}>{o.trackingNumber}</code></span>}
              {o.trackingNumber && (
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(o.courier + ' tracking ' + o.trackingNumber)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 600, color: 'var(--orange)' }}
                >
                  Track Package →
                </a>
              )}
            </div>
          )}
        </div>
      )}
      <div style={{ padding: '10px 18px 14px', borderTop: '1px solid var(--line)', background: '#fafafa', display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <Link to={`/order/${o.id}`} className="btn btn--sm btn--outline">
          <Eye width={14} height={14} /> Order Details
        </Link>
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={() => { if (!openOrderInvoice(o, settings)) toast('Please allow pop-ups to print invoice', { tone: 'error' }) }}
        >
          <Printer width={14} height={14} /> Download / Print Invoice
        </button>
      </div>
    </div>
  )
}
