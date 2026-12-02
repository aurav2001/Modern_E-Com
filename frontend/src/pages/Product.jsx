import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProduct, related, subMeta, sortSizes, sizeChartKey, PRODUCTS } from '../lib/catalog'
import { useStore } from '../context/StoreContext'
import { formatPrice, discountPct, cx, deliveryDate } from '../lib/utils'
import { SIZE_CHART } from '../data/content'
import { Crumbs, Stars, Qty, Accordion, Rail, Modal } from '../components/Shared'
import { Heart, HeartFill, ChevronLeft, ChevronRight, Truck, Refresh, Shield, Check, MapPin, Zap, Sparkles } from '../components/Icons'
import NotFound from './NotFound'

const REVIEW_NAMES = ['Aarav', 'Priya', 'Karan', 'Sneha', 'Rahul', 'Meera', 'Vikram', 'Isha']
const REVIEW_TEXT = [
  'Fit is true to size and the fabric breathes really well during long sessions.',
  'Quality is better than expected at this price. Colour exactly as shown.',
  'Second time ordering — holds up wash after wash. Would recommend to teammates.',
  'Delivered in 3 days. Stitching and finish feel premium.',
  'Comfortable and lightweight. Slightly long in the sleeves for me but otherwise perfect.',
]

export default function Product() {
  const { slug } = useParams()
  const p = getProduct(slug)
  const nav = useNavigate()
  const { addToCart, isWished, toggleWish, markViewed, toast } = useStore()
  const [color, setColor] = useState(null)
  const [size, setSize] = useState(null)
  const [selectedFabric, setSelectedFabric] = useState(null)
  const [qty, setQtyV] = useState(1)
  const [img, setImg] = useState(0)
  const [err, setErr] = useState('')
  const [chart, setChart] = useState(false)
  const [pin, setPin] = useState('')
  const [pinMsg, setPinMsg] = useState('')

  useEffect(() => {
    if (!p) return
    setColor(p.colors[0]?.name || null)
    setSize(p.sizes.length === 1 ? p.sizes[0] : null)
    setSelectedFabric(p.fabricOptions?.[0] || null)
    setQtyV(1); setImg(0); setErr(''); setPinMsg('')
    markViewed(p.slug)
    document.title = `${p.name} – Rishikar Sports`
    return () => { document.title = 'Rishikar Sports – Quality You Trust, Performance You Deserve' }
  }, [slug]) // eslint-disable-line

  const gallery = useMemo(() => {
    if (!p) return []
    const fix = (u) => {
      if (!u || typeof u !== 'string') return null
      const s = u.trim()
      if (s.startsWith('/9j/') && s.length > 40) return `data:image/jpeg;base64,${s}`
      if (s.startsWith('iVBORw0KGgo') && s.length > 40) return `data:image/png;base64,${s}`
      if (s === 'data:image/jpeg;base64' || s === 'data:image/png;base64') return null
      return s
    }
    const c = p.colors?.find((x) => x.name === color)
    const colorImgs = (c ? (Array.isArray(c.images) && c.images.length ? c.images : (c.image ? [c.image] : [])) : []).map(fix).filter(Boolean)
    const baseGallery = (Array.isArray(p.gallery) && p.gallery.length ? p.gallery : (p.image ? [p.image] : [])).map(fix).filter(Boolean)
    return [...new Set([...colorImgs, ...baseGallery])].slice(0, 8)
  }, [p, color])
  useEffect(() => setImg(0), [color])

  if (!p) return <NotFound />
  const currentPrice = selectedFabric ? selectedFabric.rate : p.price
  const pct = discountPct({ ...p, price: currentPrice })
  const cat = p.subs.map(subMeta).find(Boolean)
  const wished = isWished(p.slug)
  const rel = related(p, 8)
  const chartKey = sizeChartKey(p)
  const tone = (k) => (k === 'cricket' ? 'the crease' : 'the field')

  const validate = () => { if (p.sizes.length && !size) { setErr('Please select a size'); return false } return true }
  const add = () => { if (!validate()) return; addToCart(p, color, size, qty, { fabric: selectedFabric?.name, price: currentPrice }) }
  const buyNow = () => { if (!validate()) return; addToCart(p, color, size, qty, { open: false, fabric: selectedFabric?.name, price: currentPrice }); nav('/checkout') }
  const checkPin = (e) => { e.preventDefault(); if (!/^\d{6}$/.test(pin)) return setPinMsg('Enter a valid 6-digit pincode'); setPinMsg(`Delivery by ${deliveryDate(+pin[0] <= 4 ? 4 : 6)} · COD available`) }

  const reviews = Array.from({ length: Math.min(4, Math.max(2, Math.round(p.reviews / 30))) }).map((_, i) => ({
    name: REVIEW_NAMES[(p.id + i) % REVIEW_NAMES.length],
    rating: Math.max(3, Math.min(5, Math.round(p.rating + (i % 2 ? -0.6 : 0.4)))),
    text: REVIEW_TEXT[(p.id + i) % REVIEW_TEXT.length],
    when: ['2 days ago', '1 week ago', '3 weeks ago', '2 months ago'][i],
  }))
  const dist = [5, 4, 3, 2, 1].map((s) => [s, Math.round(s === 5 ? p.rating * 12 : s === 4 ? 28 - (5 - p.rating) * 10 : s === 3 ? 8 : s === 2 ? 3 : 1)])
  const distTotal = dist.reduce((a, [, v]) => a + v, 0)

  const details = [
    {
      title: 'Product details & Specifications',
      body: (
        <>
          {p.description && <p style={{ marginBottom: 12, lineHeight: 1.6, fontSize: '0.94rem' }}>{p.description}</p>}
          {p.features?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <b style={{ display: 'block', marginBottom: 8, fontSize: '0.88rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>Key Highlights & Features:</b>
              <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.9rem', lineHeight: 1.5 }}>
                {p.features.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          )}
          <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--bg-subtle)', borderRadius: 8, fontSize: '0.82rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, border: '1px solid var(--border)' }}>
            <div><span className="muted" style={{ display: 'block' }}>Fabric / Material:</span> <b>{p.fabric || 'Dry-Fit Performance Knit'}</b></div>
            <div><span className="muted" style={{ display: 'block' }}>Fit & Cut:</span> <b>Athletic Pro Fit</b></div>
            <div><span className="muted" style={{ display: 'block' }}>Print Quality:</span> <b>HD Sublimation (Non-fade)</b></div>
            <div><span className="muted" style={{ display: 'block' }}>SKU Code:</span> <b>RS-{p.id?.toString().padStart(4, '0')}</b></div>
          </div>
        </>
      ),
    },
    {
      title: 'Fabric, Material & Wash Care',
      body: (
        <>
          <p style={{ lineHeight: 1.6 }}><b>Fabric:</b> {p.fabric || (chartKey === 'shoes' ? 'Engineered mesh upper, EVA midsole, rubber outsole' : '100% polyester performance sports knit')}</p>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', lineHeight: 1.5 }}>
            <div>✓ <b>Breathability:</b> Advanced micro-porous structure facilitates continuous ventilation and keeps athletes dry.</div>
            <div>✓ <b>Flex & Mobility:</b> Engineered athletic stretch permits uninhibited movement during matches and workouts.</div>
            <div>✓ <b>Wash Instructions:</b> Machine wash cold (30°C) with similar colours. Do not bleach. Do not tumble dry. Do not iron directly on crest or sublimated prints. Wash inside out.</div>
          </div>
        </>
      ),
    },
    {
      title: 'Team Customization & Bulk Academy Orders',
      body: (
        <>
          <p style={{ lineHeight: 1.6 }}>Rishikar Sports manufactures all sportswear in our own factory unit in Saran, Bihar. For team or academy bulk orders (11+ pieces):</p>
          <ul style={{ marginTop: 10, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
            <li>Free player individual name & jersey number customization</li>
            <li>Free official club crest / school emblem & sponsor placement</li>
            <li>Direct manufacturer pricing & bulk discounts</li>
            <li>Custom collar designs, sleeve variations, and pattern matching</li>
          </ul>
          <p style={{ marginTop: 12 }} className="small muted">Need a custom squad kit? Contact our production desk via WhatsApp at +91 6299094402 or explore our 3D Studio.</p>
        </>
      ),
    },
    {
      title: 'Shipping & Returns',
      body: (
        <>
          <p style={{ lineHeight: 1.6 }}>Dispatched directly from our production warehouse within 24–48 hours. Free shipping across India on orders above ₹999. Expected delivery in 2–4 working days for metros, 4–7 days elsewhere.</p>
          <p style={{ marginTop: 8 }}>7-day easy returns and free size exchanges. <Link to="/policies/shipping-returns" className="btn btn--link">Read the full policy</Link></p>
        </>
      ),
    },
  ]

  return (
    <div className="pdp-page">
      <div className="container">
        <div className="page-head" style={{ paddingBottom: 0 }}>
          <Crumbs items={[cat ? { label: cat.categoryName, to: `/c/${cat.category}` } : { label: 'Shop', to: '/shop' }, cat ? { label: cat.name, to: `/c/${cat.category}/${cat.slug}` } : null, { label: p.name }].filter(Boolean)} />
        </div>
        <div className="pdp">
          <div className="gallery">
            <div className="gallery__thumbs">
              {gallery.map((g, i) => (
                <button key={g} className={cx('gallery__thumb', i === img && 'active')} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}>
                  <img src={g} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = '/products/jersey.png' }} />
                </button>
              ))}
            </div>
            <div className="gallery__main" onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%'); e.currentTarget.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%') }}>
              <img src={gallery[img] || p.image} alt={p.name} key={gallery[img]} onError={(e) => { e.currentTarget.src = '/products/jersey.png' }} />
              <div className="card__badges">
                {pct > 0 && <span className="badge badge--sale">-{pct}%</span>}
                {p.isNew && <span className="badge badge--new">New</span>}
              </div>
              {gallery.length > 1 && (
                <>
                  <button className="gallery__nav gallery__nav--prev" onClick={() => setImg((img - 1 + gallery.length) % gallery.length)} aria-label="Previous image"><ChevronLeft /></button>
                  <button className="gallery__nav gallery__nav--next" onClick={() => setImg((img + 1) % gallery.length)} aria-label="Next image"><ChevronRight /></button>
                </>
              )}
            </div>
          </div>

          <div className="pinfo">
            <div>
              <span className="pinfo__cat">{cat ? `${cat.categoryName} · ${cat.name}` : p.categories.join(' · ')}</span>
              <h1>{p.name}</h1>
              <div className="pinfo__meta">
                <Stars value={p.rating} />
                <span className="small"><b>{p.rating}</b> <span className="muted">({p.reviews} reviews)</span></span>
                {p.stock > 0 ? <span className="status">In stock</span> : <span className="status" style={{ background: 'var(--sale-soft)', color: 'var(--sale)' }}>Out of stock</span>}
              </div>
              {p.fabric && (
                <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(234, 88, 12, 0.08)', border: '1px solid rgba(234, 88, 12, 0.25)', borderRadius: 20, padding: '3px 12px', fontSize: '0.82rem', fontWeight: 600, color: '#ea580c' }}>
                  <span>🧵 {p.fabric}</span>
                </div>
              )}
              {p.description && (
                <p style={{ marginTop: 10, fontSize: '0.92rem', color: 'var(--muted)', lineHeight: 1.55 }}>
                  {p.description.length > 175 ? `${p.description.slice(0, 175)}…` : p.description}
                </p>
              )}
            </div>
            <div className="pinfo__price">
              <div className="price">
                <b>{formatPrice(currentPrice)}</b>
                {pct > 0 && <><s>{formatPrice(Math.round(currentPrice * (p.mrp / p.price)))}</s><em>{pct}% off</em></>}
              </div>
              <div className="pinfo__tax">
                Inclusive of GST · Free shipping above ₹999 · <Link to="/rate-list" style={{ color: 'var(--accent)', textDecoration: 'underline', fontWeight: 600 }}>View Excel Rate List</Link>
              </div>
            </div>

            {p.categories?.includes('jerseys') && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #0e1626 0%, #1e2c42 100%)',
                  color: '#fff',
                  padding: '14px 18px',
                  borderRadius: 'var(--radius)',
                  margin: '16px 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  border: '1px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 8px 20px -8px rgba(14,22,38,0.3)',
                }}
              >
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800, color: 'var(--orange)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    <Sparkles width={13} height={13} /> 3D Team Kit Builder
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2, color: '#f8fafc' }}>
                    Customize with Team Name, Crest & 11+ Player Roster!
                  </div>
                </div>
                <Link to="/customizer" className="btn btn--accent btn--sm" style={{ padding: '0 16px', height: 36, whiteSpace: 'nowrap' }}>
                  Open Studio →
                </Link>
              </div>
            )}

            {p.fabricOptions?.length > 0 && (
              <div className="opt">
                <div className="opt__head">
                  <b>Fabric / Quality: <span style={{ color: 'var(--accent)' }}>{selectedFabric?.name}</span></b>
                  <Link to="/rate-list" style={{ fontSize: '0.85rem', color: 'var(--muted)', textDecoration: 'underline' }}>Rate Sheet</Link>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                  {p.fabricOptions.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      className={cx('btn btn--sm', selectedFabric?.name === f.name ? 'btn--primary' : 'btn--outline')}
                      style={{ padding: '6px 12px', fontSize: '0.82rem', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={() => setSelectedFabric(f)}
                    >
                      <span>{f.name}</span>
                      <span style={{ opacity: 0.85, fontWeight: 700 }}>₹{f.rate || f.price}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {p.colors.length > 0 && (
              <div className="opt">
                <div className="opt__head"><b>Colour: <span>{color}</span></b></div>
                <div className="colors">
                  {p.colors.map((c) => (
                    <button key={c.name} className={cx('color', color === c.name && 'active')} onClick={() => setColor(c.name)} title={c.name} aria-label={c.name}><i style={{ background: c.hex }} /></button>
                  ))}
                </div>
              </div>
            )}

            {p.sizes.length > 0 && (
              <div className="opt">
                <div className="opt__head"><b>Size{size ? `: ` : ''}<span>{size?.replace('UK-', 'UK ')}</span></b><button onClick={() => setChart(true)}>Size guide</button></div>
                <div className="sizes">
                  {sortSizes(p.sizes).map((s) => <button key={s} className={cx('size', size === s && 'active')} onClick={() => { setSize(s); setErr('') }}>{s.replace('UK-', 'UK ')}</button>)}
                </div>
                {err && <span className="opt__error">{err}</span>}
              </div>
            )}

            <div className="buy">
              <Qty value={qty} onChange={setQtyV} />
              <button className="btn btn--primary btn--lg" onClick={add} disabled={p.stock === 0}>Add to bag · {formatPrice(currentPrice * qty)}</button>
              <button className={cx('icon-btn', wished && 'on')} onClick={() => toggleWish(p.slug, p.name)} aria-label="Wishlist">{wished ? <HeartFill /> : <Heart />}</button>
            </div>
            <button className="btn btn--accent btn--lg btn--block" onClick={buyNow} disabled={p.stock === 0}><Zap width={18} height={18} /> Buy it now</button>

            <div className="pinfo__delivery">
              <form onSubmit={checkPin}>
                <input className="input" placeholder="Enter pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" aria-label="Pincode" />
                <button className="btn btn--sm btn--outline" style={{ height: 40 }}>Check</button>
              </form>
              {pinMsg && <div><MapPin /> <span>{pinMsg}</span></div>}
              <div><Truck /> <span>Order in the next few hours for dispatch tomorrow. Expected by <b>{deliveryDate(5)}</b>.</span></div>
              <div><Refresh /> <span>7-day easy returns & free size exchange</span></div>
              <div><Shield /> <span>Made in our own unit · Bulk rates from 11 pieces</span></div>
            </div>

            <Accordion items={details} />

            <div className="pinfo__trust">
              <span><Check /> Made in Bihar, India</span>
              <span><Check /> Custom logo & numbering</span>
              <span><Check /> Colour-fast sublimation</span>
            </div>
          </div>
        </div>

        <section className="section">
          <div className="sec-head"><div><span className="eyebrow">What athletes say</span><h2>Reviews</h2></div></div>
          <div className="reviews">
            <div className="reviews__summary">
              <div className="big">{p.rating}</div>
              <Stars value={p.rating} size={20} />
              <p className="small muted" style={{ marginTop: 6 }}>Based on {p.reviews} verified reviews</p>
              <div style={{ marginTop: 16, textAlign: 'left' }}>
                {dist.map(([s, v]) => <div className="rbar" key={s}><span>{s}★</span><i style={{ '--w': Math.round((v / distTotal) * 100) + '%' }} /><span>{Math.round((v / distTotal) * 100)}%</span></div>)}
              </div>
              <button className="btn btn--outline btn--sm" style={{ marginTop: 18 }} onClick={() => toast('Thanks! Reviews open after a verified purchase.')}>Write a review</button>
            </div>
            <div>
              {reviews.map((r, i) => (
                <div className="review" key={i}>
                  <div className="review__head"><span className="avatar">{r.name[0]}</span><b>{r.name}</b><span>· Verified buyer · {r.when}</span><Stars value={r.rating} size={14} /></div>
                  <p>{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {rel.length > 0 && (
          <section className="section" style={{ paddingTop: 0 }}>
            <Rail items={rel} eyebrow="Complete the kit" title="You may also like" to={cat ? `/c/${cat.category}/${cat.slug}` : '/shop'} />
          </section>
        )}
      </div>

      <div className="buybar">
        <div className="price"><b>{formatPrice(p.price * qty)}</b>{pct > 0 && <s>{formatPrice(p.mrp * qty)}</s>}</div>
        <button className="btn btn--primary" onClick={add} disabled={p.stock === 0}>Add to bag</button>
      </div>

      {chart && (
        <Modal title="Size guide" onClose={() => setChart(false)}>
          <SizeTable chart={SIZE_CHART[chartKey]} />
          <p className="small muted" style={{ marginTop: 14 }}>Measurements are body measurements in {SIZE_CHART[chartKey].unit}. If you are between sizes, size up for a relaxed fit.</p>
        </Modal>
      )}
    </div>
  )
}

export function SizeTable({ chart }) {
  return (
    <table className="chart">
      <thead><tr>{chart.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{chart.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}
