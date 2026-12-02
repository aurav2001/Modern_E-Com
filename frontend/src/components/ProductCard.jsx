import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { formatPrice, discountPct, cx } from '../lib/utils'
import { subMeta } from '../lib/catalog'
import { Heart, HeartFill, Bag, Star } from './Icons'
import QuickAdd from './QuickAdd'

export default function ProductCard({ p, showCat = true }) {
  const { isWished, toggleWish } = useStore()
  const [quick, setQuick] = useState(false)
  const [activeImg, setActiveImg] = useState(null)
  const pct = discountPct(p)

  // Find hover / secondary photo:
  // 1. Explicit hoverImage
  // 2. Different photo from gallery
  // 3. Different photo from color variants
  const alt =
    p.hoverImage ||
    (Array.isArray(p.gallery) ? p.gallery.find((g) => g && g !== p.image) : null) ||
    (Array.isArray(p.colors) ? p.colors.find((c) => (c.image && c.image !== p.image) || (Array.isArray(c.images) && c.images.find((img) => img && img !== p.image)))?.image : null)

  const wished = isWished(p.slug)
  const cat = Array.isArray(p.subs) ? p.subs.map(subMeta).find(Boolean) : null
  const cleanUrl = (src) => {
    if (!src || typeof src !== 'string') return '/products/jersey.png'
    let s = src.trim()
    if (s.startsWith('/9j/') && s.length > 40) return `data:image/jpeg;base64,${s}`
    if (s.startsWith('iVBORw0KGgo') && s.length > 40) return `data:image/png;base64,${s}`
    if (s === 'data:image/jpeg;base64' || s === 'data:image/png;base64' || s === 'data:image/jpeg;base64,' || s === 'data:image/png;base64,') {
      return '/products/jersey.png'
    }
    if (s.startsWith('data:')) {
      const comma = s.indexOf(',')
      return comma !== -1 && s.length > comma + 10 ? s : '/products/jersey.png'
    }
    return s.includes(',') ? s.split(',')[0].trim() : s
  }
  const displayedMain = cleanUrl(activeImg || p.image)
  const cleanAlt = alt ? cleanUrl(alt) : null
  const showHoverAlt = !activeImg && Boolean(cleanAlt)

  return (
    <article className="card" onMouseLeave={() => setActiveImg(null)}>
      <div className="card__media">
        <img
          className={cx('main', showHoverAlt && 'has-alt')}
          src={displayedMain}
          alt={p.name}
          loading="lazy"
          onError={(e) => { e.currentTarget.src = '/products/jersey.png' }}
        />
        {showHoverAlt && (
          <img
            className="alt"
            src={cleanAlt}
            alt=""
            loading="lazy"
            onError={(e) => { e.currentTarget.src = '/products/jersey.png' }}
          />
        )}
        <div className="card__badges">
          {pct > 0 && <span className="badge badge--sale">-{pct}%</span>}
          {p.isNew && <span className="badge badge--new">New</span>}
          {p.stock > 0 && p.stock <= 5 && <span className="badge badge--low">Only {p.stock} left</span>}
        </div>
        <button className={cx('card__wish', wished && 'on')} onClick={() => toggleWish(p.slug, p.name)} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}>
          {wished ? <HeartFill /> : <Heart />}
        </button>
        <button
          type="button"
          className="card__quick"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setQuick(true)
          }}
          aria-label="Quick add"
        >
          <Bag /> <span>Quick add</span>
        </button>
      </div>
      <div className="card__body">
        {showCat && <span className="card__cat">{cat ? `${cat.categoryName} · ${cat.name}` : (p.categories?.[0] || '')}</span>}
        <h3 className="card__name" style={{ fontFamily: 'var(--font-body)', textTransform: 'none' }}>
          <Link to={`/product/${p.slug}`}>{p.name}</Link>
        </h3>
        <div className="card__row">
          <div className="price">
            <b>{formatPrice(p.price)}</b>
            {pct > 0 && <s>{formatPrice(p.mrp)}</s>}
          </div>
          <span className="rating"><Star /> <b>{p.rating}</b> ({p.reviews})</span>
        </div>
        {p.colors && p.colors.length > 1 && (
          <div className="swatches">
            {p.colors.slice(0, 5).map((c) => {
              const cImg = c.image || (Array.isArray(c.images) ? c.images[0] : null)
              return (
                <button
                  type="button"
                  key={c.name}
                  className={cx('swatch', activeImg === cImg && 'active')}
                  style={{ background: c.hex }}
                  title={c.name}
                  onMouseEnter={() => cImg && setActiveImg(cImg)}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (cImg) setActiveImg(cImg)
                  }}
                />
              )
            })}
            {p.colors.length > 5 && <small>+{p.colors.length - 5}</small>}
          </div>
        )}
      </div>
      {quick && <QuickAdd p={p} onClose={() => setQuick(false)} />}
    </article>
  )
}
