import fs from 'fs'
import path from 'path'

const rawInput = `
RS BAG PACK PRO 	Accessories	BAG 	₹1,500.00 	1900	100	Free Size	COUSTOMIZE 			
RS BAG PACK LITE 	Accessories	BAG 	₹1,300.00 	1700	100	Free Size	COUSTOMIZE 			
RS BAG PACK 	Accessories	BAG 	₹1,100.00 	1500	100	Free Size	COUSTOMIZE 			
RS cap with logo 	Accessories	CAP	₹300.00 	400	100	Free Size	COUSTOMIZE 			
RS cap with name 	Accessories	CAP	₹300.00 	400	100	Free Size	COUSTOMIZE 			
RS cap with name and logo 	Accessories	CAP	₹350.00 	450	100	Free Size	COUSTOMIZE 			
RS Hat with name 	Accessories	CAP	₹310.00 	410	100	Free Size	COUSTOMIZE 			
RS hat with logo	Accessories	CAP	₹310.00 	410	100	Free Size	COUSTOMIZE 			
RS hat with logo and name 	Accessories	CAP	₹360.00 	460	100	Free Size	COUSTOMIZE 			
RS full sweater 	Accessories	Sweater 	₹1,400.00 	1800	100	Free Size	COUSTOMIZE 	NS LYCRA 		
RS half sweater 	Accessories	Sweater 	₹1,100.00 	1500	100	Free Size	COUSTOMIZE 	NS LYCRA 		
RS hooddies 	Accessories	HOODDIES	₹1,300.00 	1700	100	Free Size	COUSTOMIZE 	NS LYCRA 		
RS kit bag pro 	Accessories	BAG 	₹5,500.00 	7000	100	Free Size	COUSTOMIZE 			
RS kit bag lite 	Accessories	BAG 	₹4,500.00 	6000	100	Free Size	COUSTOMIZE 			
RS kit bag 	Accessories	BAG 	₹3,500.00 	5000	100	Free Size	COUSTOMIZE 			
RS SHORTS PLAIN 	Accessories	SHORTS	₹320.00 	420	100	S, M, L, XL, XXL	Navy Blue, Black, white	4 WAY LYCRA		
RS SHORTS PLAIN 	Accessories	SHORTS	₹300.00 	400	100	S, M, L, XL, XXL	Navy Blue, Black, white	AIRMESH		
RS SHORTS PLAIN 	Accessories	SHORTS	₹250.00 	350	100	S, M, L, XL, XXL	Navy Blue, Black, white	DOTKNIT		
RS SHORTS PLAIN 	Accessories	SHORTS	₹230.00 	330	100	S, M, L, XL, XXL	Navy Blue, Black, white	PMC		
RS SHORTS PLAIN 	Accessories	SHORTS	₹200.00 	300	100	S, M, L, XL, XXL	Navy Blue, Black, white	SUPERPOLLY		
RS SUBLIMATION SHORTS 	Accessories	SHORTS	₹400.00 	549	100	S, M, L, XL, XXL	Navy Blue, Black, white	4 WAY LYCRA		
RS SUBLIMATION SHORTS 	Accessories	SHORTS	₹350.00 	499	100	S, M, L, XL, XXL	Navy Blue, Black, white	AIRMESH		
RS SUBLIMATION SHORTS 	Accessories	SHORTS	₹300.00 	449	100	S, M, L, XL, XXL	Navy Blue, Black, white	DOTKNIT		
RS SUBLIMATION SHORTS 	Accessories	SHORTS	₹280.00 	399	100	S, M, L, XL, XXL	Navy Blue, Black, white	PMC		
RS SUBLIMATION SHORTS 	Accessories	SHORTS	₹250.00 	349	100	S, M, L, XL, XXL	Navy Blue, Black, white	SUPERPOLLY		
RS TRACKSUIT PLAIN 	Accessories	TRACK SUIT	₹1,400.00 	1800	100	S, M, L, XL, XXL	Navy Blue, Black, white	NS LYCRA 		
RS TRACSUIT SUBLIMATION 	Accessories	TRACK SUIT	₹1,500.00 	1900	100	S, M, L, XL, XXL	Navy Blue, Black, white	NS LYCRA 		
RS TRACKSUIT PREMIUM 	Accessories	TRACK SUIT	₹1,700.00 	2100	100	S, M, L, XL, XXL	Navy Blue, Black, white	NS LYCRA 		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹470.00 	670	100	S, M, L, XL, XXL	Navy Blue, Black, white 	4 WAY LYCRA		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹450.00 	650	100	S, M, L, XL, XXL	Navy Blue, Black, white 	4 WAY LYCRA		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹390.00 	590	100	S, M, L, XL, XXL	Navy Blue, Black, white 	4 WAY LYCRA		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹410.00 	610	100	S, M, L, XL, XXL	Navy Blue, Black, white 	4 WAY LYCRA		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹530.00 	730	100	S, M, L, XL, XXL	Navy Blue, Black, white 	AIRMESH		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹499.00 	699	100	S, M, L, XL, XXL	Navy Blue, Black, white 	AIRMESH		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹440.00 	640	100	S, M, L, XL, XXL	Navy Blue, Black, white 	AIRMESH		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹420.00 	620	100	S, M, L, XL, XXL	Navy Blue, Black, white 	AIRMESH		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹450.00 	649	100	S, M, L, XL, XXL	Navy Blue, Black, white 	Dotknit		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹420.00 	620	100	S, M, L, XL, XXL	Navy Blue, Black, white 	Dotknit		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹370.00 	570	100	S, M, L, XL, XXL	Navy Blue, Black, white 	Dotknit		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹350.00 	550	100	S, M, L, XL, XXL	Navy Blue, Black, white 	Dotknit		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹470.00 	670	100	S, M, L, XL, XXL	Navy Blue, Black, white 	FUSION		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹450.00 	650	100	S, M, L, XL, XXL	Navy Blue, Black, white 	FUSION		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹410.00 	610	100	S, M, L, XL, XXL	Navy Blue, Black, white 	FUSION		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹390.00 	590	100	S, M, L, XL, XXL	Navy Blue, Black, white 	FUSION		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹580.00 	780	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹550.00 	750	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹470.00 	570	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹450.00 	550	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD		
RS collar full sleeves tshirt	jerseys	cricket-jerseys	₹620.00 	820	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD LITE		
RS collar half sleeves tshirt 	jerseys	cricket-jerseys	₹600.00 	800	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD LITE		
RS round neck full sleevs tshirt	jerseys	cricket-jerseys	₹550.00 	750	100	S, M, L, XL, XXL	Navy Blue, Black, white	JACQUARD LITE		
RS round neck half sleeves tshirt	jerseys	cricket-jerseys	₹520.00 	720	100	S, M, L, XL, XXL	Navy Blue, Black, white 	JACQUARD LITE		
RS lower plain 	jerseys	Lower	₹400.00 	600	100	S, M, L, XL, XXL	Navy Blue, Black, white 	DAIGONAL , WAFFEL , LYCRA		
RS LOWER SUBLIMATION 	jerseys	Lower	₹550.00 	750	100	S, M, L, XL, XXL	Navy Blue, Black, white	DAIGONAL , WAFFEL , LYCRA		
RS matty polo tshirt 	jerseys	Tshirt 	₹300.00 	499	100	S, M, L, XL, XXL	Navy Blue, Black, white	POLO		
RS SLEVLESS TSHIRT	jerseys	Tshirt 	₹350.00 	499	100	S, M, L, XL, XXL	Navy Blue, Black, white	Dotknit		
`

// Helper to determine image, gallery, and colors based on product attributes
function getMediaConfig(name, category, subcategory, fabric, price) {
  const normName = name.toLowerCase().trim()
  const normSub = subcategory.toLowerCase().trim()
  const normFab = (fabric || '').toUpperCase().trim()

  // 1. BAGS
  if (normName.includes('bag')) {
    return {
      image: '/products/bag.png',
      gallery: ['/products/bag.png'],
      colors: [
        { name: 'Navy & Black', hex: '#0e2140', image: '/products/bag.png', images: ['/products/bag.png'] },
        { name: 'Black & Gold', hex: '#111827', image: '/products/bag.png', images: ['/products/bag.png'] }
      ]
    }
  }

  // 2. CAPS & HATS
  if (normName.includes('hat')) {
    const isNavy = normName.includes('logo') && !normName.includes('name')
    const mainImg = isNavy ? '/products/rs/rs-prod-54.jpg' : '/products/rs/rs-prod-01.jpg'
    return {
      image: mainImg,
      gallery: ['/products/rs/rs-prod-01.jpg', '/products/rs/rs-prod-54.jpg'],
      colors: [
        { name: 'Royal Blue', hex: '#1d4ed8', image: '/products/rs/rs-prod-01.jpg', images: ['/products/rs/rs-prod-01.jpg'] },
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-54.jpg', images: ['/products/rs/rs-prod-54.jpg'] }
      ]
    }
  }
  if (normName.includes('cap')) {
    const isBCA = normName.includes('name') && !normName.includes('logo')
    const mainImg = isBCA ? '/products/rs/rs-prod-09.jpg' : '/products/rs/rs-prod-03.jpg'
    return {
      image: mainImg,
      gallery: ['/products/rs/rs-prod-03.jpg', '/products/rs/rs-prod-09.jpg', '/products/cap.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-03.jpg', images: ['/products/rs/rs-prod-03.jpg'] },
        { name: 'Royal & Gold', hex: '#1e40af', image: '/products/rs/rs-prod-09.jpg', images: ['/products/rs/rs-prod-09.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/cap.png', images: ['/products/cap.png'] }
      ]
    }
  }

  // 3. SWEATERS & HOODIES
  if (normName.includes('hooddie') || normName.includes('hoodie')) {
    return {
      image: '/products/rs/rs-prod-52.jpg',
      gallery: ['/products/rs/rs-prod-52.jpg', '/products/rs/rs-prod-45.jpg', '/products/hoodie.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-52.jpg', images: ['/products/rs/rs-prod-52.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/hoodie.png', images: ['/products/hoodie.png'] },
        { name: 'White / Tri-Color', hex: '#f8fafc', image: '/products/rs/rs-prod-45.jpg', images: ['/products/rs/rs-prod-45.jpg'] }
      ]
    }
  }
  if (normName.includes('sweater')) {
    return {
      image: '/products/rs/rs-prod-44.jpg',
      gallery: ['/products/rs/rs-prod-44.jpg', '/products/jacket.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-44.jpg', images: ['/products/rs/rs-prod-44.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/jacket.png', images: ['/products/jacket.png'] },
        { name: 'White', hex: '#f8fafc', image: '/products/rs/rs-prod-44.jpg', images: ['/products/rs/rs-prod-44.jpg'] }
      ]
    }
  }

  // 4. TRACKSUIT
  if (normName.includes('tracksuit') || normName.includes('tracsuit')) {
    const isPlain = normName.includes('plain')
    const mainImg = isPlain ? '/products/rs/rs-prod-04.jpg' : '/products/rs/rs-prod-43.jpg'
    return {
      image: mainImg,
      gallery: ['/products/rs/rs-prod-43.jpg', '/products/rs/rs-prod-04.jpg', '/products/jacket.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-43.jpg', images: ['/products/rs/rs-prod-43.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-04.jpg', images: ['/products/rs/rs-prod-04.jpg'] },
        { name: 'White / Light', hex: '#f8fafc', image: '/products/jacket.png', images: ['/products/jacket.png'] }
      ]
    }
  }

  // 5. SHORTS
  if (normName.includes('shorts')) {
    const isSub = normName.includes('sublimation')
    let mainImg = isSub ? '/products/rs/rs-prod-02.jpg' : '/products/rs/rs-prod-06.jpg'
    if (normFab.includes('AIRMESH')) mainImg = '/products/rs/rs-prod-07.jpg'
    if (normFab.includes('LYCRA')) mainImg = '/products/rs/rs-prod-08.jpg'

    return {
      image: mainImg,
      gallery: ['/products/rs/rs-prod-02.jpg', '/products/rs/rs-prod-06.jpg', '/products/rs/rs-prod-07.jpg', '/products/rs/rs-prod-08.jpg', '/products/shorts.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-06.jpg', images: ['/products/rs/rs-prod-06.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-02.jpg', images: ['/products/rs/rs-prod-02.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/shorts.png', images: ['/products/shorts.png'] }
      ]
    }
  }

  // 6. LOWERS
  if (normName.includes('lower')) {
    const isSub = normName.includes('sublimation')
    const mainImg = isSub ? '/products/rs/rs-prod-33.jpg' : '/products/rs/rs-prod-04.jpg'
    return {
      image: mainImg,
      gallery: ['/products/rs/rs-prod-33.jpg', '/products/rs/rs-prod-04.jpg', '/products/rs/rs-prod-53.jpg', '/products/rs/rs-prod-18.jpg', '/products/pants.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-53.jpg', images: ['/products/rs/rs-prod-53.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-04.jpg', images: ['/products/rs/rs-prod-04.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/rs/rs-prod-18.jpg', images: ['/products/rs/rs-prod-18.jpg'] }
      ]
    }
  }

  // 7. SLEEVELESS TSHIRT
  if (normName.includes('slevless') || normName.includes('sleeveless')) {
    return {
      image: '/products/rs/rs-prod-40.jpg',
      gallery: ['/products/rs/rs-prod-40.jpg', '/products/rs/rs-prod-41.jpg'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-40.jpg', images: ['/products/rs/rs-prod-40.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-41.jpg', images: ['/products/rs/rs-prod-41.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/jersey.png', images: ['/products/jersey.png'] }
      ]
    }
  }

  // 8. POLO T-SHIRTS
  if (normName.includes('polo')) {
    return {
      image: '/products/rs/rs-prod-55.jpg',
      gallery: ['/products/rs/rs-prod-55.jpg', '/products/rs/rs-prod-38.jpg', '/products/polo.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: '/products/rs/rs-prod-55.jpg', images: ['/products/rs/rs-prod-55.jpg'] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-38.jpg', images: ['/products/rs/rs-prod-38.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/polo.png', images: ['/products/polo.png'] }
      ]
    }
  }

  // 9. COLLAR FULL SLEEVES
  if (normName.includes('collar') && (normName.includes('full') || normName.includes('full sleevs'))) {
    let mainImg = '/products/rs/rs-prod-34.jpg'
    if (normFab.includes('AIRMESH')) mainImg = '/products/rs/rs-prod-15.jpg'
    if (normFab.includes('DOTKNIT')) mainImg = '/products/rs/rs-prod-26.jpg'
    if (normFab.includes('FUSION')) mainImg = '/products/rs/rs-prod-30.jpg'
    if (normFab.includes('JACQUARD LITE')) mainImg = '/products/rs/rs-prod-57.jpg'
    if (normFab.includes('JACQUARD') && !normFab.includes('LITE')) mainImg = '/products/rs/rs-prod-62.jpg'

    return {
      image: mainImg,
      gallery: [mainImg, '/products/rs/rs-prod-34.jpg', '/products/rs/rs-prod-15.jpg', '/products/rs/rs-prod-26.jpg'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: mainImg, images: [mainImg] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-26.jpg', images: ['/products/rs/rs-prod-26.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/rs/rs-prod-18.jpg', images: ['/products/rs/rs-prod-18.jpg'] }
      ]
    }
  }

  // 10. COLLAR HALF SLEEVES
  if (normName.includes('collar') && (normName.includes('half') || normName.includes('half sleevs'))) {
    let mainImg = '/products/rs/rs-prod-38.jpg'
    if (normFab.includes('AIRMESH')) mainImg = '/products/rs/rs-prod-28.jpg'
    if (normFab.includes('DOTKNIT')) mainImg = '/products/rs/rs-prod-29.jpg'
    if (normFab.includes('FUSION')) mainImg = '/products/rs/rs-prod-32.jpg'
    if (normFab.includes('JACQUARD')) mainImg = '/products/rs/rs-prod-55.jpg'

    return {
      image: mainImg,
      gallery: [mainImg, '/products/rs/rs-prod-28.jpg', '/products/rs/rs-prod-38.jpg', '/products/polo.png'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: mainImg, images: [mainImg] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-28.jpg', images: ['/products/rs/rs-prod-28.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/polo.png', images: ['/products/polo.png'] }
      ]
    }
  }

  // 11. ROUND NECK FULL SLEEVES
  if (normName.includes('round neck') && (normName.includes('full') || normName.includes('full sleevs'))) {
    let mainImg = '/products/rs/rs-prod-20.jpg'
    if (normFab.includes('AIRMESH')) mainImg = '/products/rs/rs-prod-23.jpg'
    if (normFab.includes('DOTKNIT')) mainImg = '/products/rs/rs-prod-20.jpg'
    if (normFab.includes('FUSION')) mainImg = '/products/rs/rs-prod-27.jpg'
    if (normFab.includes('JACQUARD LITE')) mainImg = '/products/rs/rs-prod-31.jpg'
    if (normFab.includes('JACQUARD') && !normFab.includes('LITE')) mainImg = '/products/rs/rs-prod-21.jpg'

    return {
      image: mainImg,
      gallery: [mainImg, '/products/rs/rs-prod-20.jpg', '/products/rs/rs-prod-23.jpg', '/products/rs/rs-prod-27.jpg'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: mainImg, images: [mainImg] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-23.jpg', images: ['/products/rs/rs-prod-23.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/rs/rs-prod-18.jpg', images: ['/products/rs/rs-prod-18.jpg'] }
      ]
    }
  }

  // 12. ROUND NECK HALF SLEEVES
  if (normName.includes('round neck') && (normName.includes('half') || normName.includes('half sleevs'))) {
    let mainImg = '/products/rs/rs-prod-35.jpg'
    if (normFab.includes('AIRMESH')) mainImg = '/products/rs/rs-prod-40.jpg'
    if (normFab.includes('DOTKNIT')) mainImg = '/products/rs/rs-prod-36.jpg'
    if (normFab.includes('FUSION')) mainImg = '/products/rs/rs-prod-37.jpg'
    if (normFab.includes('JACQUARD LITE')) mainImg = '/products/rs/rs-prod-59.jpg'
    if (normFab.includes('JACQUARD') && !normFab.includes('LITE')) mainImg = '/products/rs/rs-prod-40.jpg'

    return {
      image: mainImg,
      gallery: [mainImg, '/products/rs/rs-prod-35.jpg', '/products/rs/rs-prod-36.jpg', '/products/rs/rs-prod-37.jpg', '/products/rs/rs-prod-40.jpg'],
      colors: [
        { name: 'Navy Blue', hex: '#0e2140', image: mainImg, images: [mainImg] },
        { name: 'Black', hex: '#111827', image: '/products/rs/rs-prod-35.jpg', images: ['/products/rs/rs-prod-35.jpg'] },
        { name: 'White', hex: '#ffffff', image: '/products/rs/rs-prod-36.jpg', images: ['/products/rs/rs-prod-36.jpg'] }
      ]
    }
  }

  // Default fallback
  return {
    image: '/products/jersey.png',
    gallery: ['/products/jersey.png'],
    colors: [
      { name: 'Navy Blue', hex: '#0e2140', image: '/products/jersey.png', images: ['/products/jersey.png'] },
      { name: 'Black', hex: '#111827', image: '/products/jersey.png', images: ['/products/jersey.png'] },
      { name: 'White', hex: '#ffffff', image: '/products/jersey.png', images: ['/products/jersey.png'] }
    ]
  }
}

// Generate unique slug
const usedSlugs = new Set()
function makeSlug(name, fabric, price) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const fabSlug = (fabric || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  let candidate = base
  if (fabSlug) candidate += `-${fabSlug}`
  if (usedSlugs.has(candidate)) {
    candidate += `-${price}`
  }
  let finalSlug = candidate
  let counter = 1
  while (usedSlugs.has(finalSlug)) {
    finalSlug = `${candidate}-${counter++}`
  }
  usedSlugs.add(finalSlug)
  return finalSlug
}

// Parse lines
const lines = rawInput.trim().split('\n').filter(l => l.trim().length > 0)
console.log(`Processing ${lines.length} products...`)

const newProducts = lines.map((line, idx) => {
  const parts = line.split('\t').map(p => p.trim())
  const name = parts[0]
  const rawCat = parts[1] || 'Accessories'
  const rawSub = parts[2] || ''
  const rawPrice = parts[3] || '0'
  const rawMrp = parts[4] || ''
  const rawStock = parts[5] || '100'
  const rawSizes = parts[6] || 'Free Size'
  const rawColors = parts[7] || 'COUSTOMIZE'
  const fabric = parts[8] || ''
  const customDesc = parts[9] || ''

  // Clean price handling decimals like ₹1,500.00 -> 1500
  const cleanPriceStr = rawPrice.replace(/[₹,\s]/g, '').split('.')[0]
  const cleanMrpStr = rawMrp.replace(/[₹,\s]/g, '').split('.')[0]
  const price = parseInt(cleanPriceStr, 10) || 0
  const mrp = parseInt(cleanMrpStr, 10) || Math.round(price * 1.4)
  const stock = parseInt(rawStock.replace(/[^0-9]/g, ''), 10) || 100

  // Categories & Subs
  const normName = name.toLowerCase().trim()
  const normCat = rawCat.toLowerCase().trim()
  const normSub = rawSub.toLowerCase().trim()
  let categories = [normCat]
  let subs = []

  if (normSub === 'bag') {
    categories = ['accessories']
    subs = ['kit-bags']
  } else if (normSub === 'cap') {
    categories = ['accessories']
    subs = ['caps']
  } else if (normSub === 'sweater' || normSub === 'hooddies') {
    categories = ['teamwear', 'accessories']
    subs = ['hoodies']
  } else if (normSub === 'shorts') {
    categories = ['teamwear', 'accessories']
    subs = ['shorts']
  } else if (normSub === 'track suit') {
    categories = ['teamwear']
    subs = ['tracksuits']
  } else if (normSub === 'lower') {
    categories = ['teamwear', 'jerseys']
    subs = ['lowers']
  } else if (normSub === 'tshirt') {
    categories = ['tshirts', 'jerseys']
    subs = normName.includes('polo') ? ['polo-tshirts'] : ['round-neck-tees', 'sleeveless-tees']
  } else if (normSub === 'cricket-jerseys') {
    categories = ['jerseys', 'tshirts']
    subs = ['cricket-jerseys', 'sublimation-jerseys']
    if (normName.includes('collar')) subs.push('polo-tshirts')
    if (normName.includes('round neck')) subs.push('round-neck-tees')
  }

  // Sizes array
  let sizes = ['Free Size']
  if (rawSizes.includes(',')) {
    sizes = rawSizes.split(',').map(s => s.trim()).filter(Boolean)
  }

  // Media
  const media = getMediaConfig(name, rawCat, rawSub, fabric, price)
  const slug = makeSlug(name, fabric, price)

  // Description & Features
  const fabDisplay = fabric ? ` Fabric: ${fabric}.` : ''
  const description = customDesc || `${name} by Rishikar Sports. Engineered for elite athletic performance and tournament durability.${fabDisplay} Complete customization available with team colors, logo, and player details.`
  
  const features = [
    `Exact pricing according to Rishikar Sports Rate List (₹${price})`,
    fabric ? `Premium ${fabric} athletic fabric` : 'High durability sports-grade material',
    'Breathable, moisture-wicking and quick-drying technology',
    'Full team customization & bulk club order support'
  ]

  return {
    id: 2001 + idx,
    name,
    slug,
    price,
    mrp,
    image: media.image,
    gallery: media.gallery,
    colors: media.colors,
    sizes,
    stock,
    categories,
    subs,
    fabric: fabric || 'Premium Sports Poly Knit',
    description,
    features,
    rating: 4.8,
    reviews: Math.floor(Math.random() * 20) + 8,
    isNew: true,
    featured: idx < 6 || idx === 25 || idx === 27,
    topSelling: idx % 4 === 0,
    createdAt: new Date().toISOString()
  }
})

// Read existing products
const backendPath = path.resolve('backend/data/products.json')
const frontendPath = path.resolve('frontend/src/data/products.json')

let existing = []
if (fs.existsSync(backendPath)) {
  existing = JSON.parse(fs.readFileSync(backendPath, 'utf8')).filter(p => !p.id || p.id < 2000)
}

// Preserve existing products and prepend or merge the 56 new products
// To give highest visibility to the new products requested by the user, we place newProducts first
const combined = [...newProducts, ...existing]

fs.writeFileSync(backendPath, JSON.stringify(combined, null, 2), 'utf8')
fs.writeFileSync(frontendPath, JSON.stringify(combined, null, 2), 'utf8')

console.log(`✅ Successfully added ${newProducts.length} new products!`)
console.log(`Total products in catalogue: ${combined.length}`)
