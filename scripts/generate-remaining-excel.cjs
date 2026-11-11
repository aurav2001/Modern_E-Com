const fs = require('fs')
const path = require('path')
const xlsx = require('xlsx')

// Products 33 to 56 (Remaining 24 items)
const remainingProducts = [
  // ── AIRMESH JERSEYS ─────────────────────────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 530,
    mrp: 730,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Collar Full Sleeves Jersey in Airmesh is engineered for high-heat tournament cricket. Perforated honeycomb micro-pores continuously vent heat and moisture while full sleeves protect arms against direct UV rays and turf abrasions.',
    features: 'High-airflow Airmesh micro-pore knit structure | Full sleeve defense against UV sunlight & boundary slides | Stiffened collar with contrast athletic tipping | 100% digital sublimation never fades or peels',
    imageUrl: '/products/rs/rs-prod-15.jpg'
  },
  {
    name: 'RS collar half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 499,
    mrp: 699,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Collar Half Sleeves Jersey in Airmesh delivers ultra-breathable match performance. Designed for hot and humid playing conditions with high moisture-dispersion fabric that keeps athletes dry.',
    features: 'Perforated Airmesh moisture-wicking technology | Tailored athletic collar with reinforced placket | Lightweight non-cling drape for rapid running | Full team crest & roster personalization available',
    imageUrl: '/products/rs/rs-prod-35.jpg'
  },
  {
    name: 'RS round neck full sleevs tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 440,
    mrp: 640,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Round Neck Full Sleeves Jersey in Airmesh combines crew-neck athletic mobility with full arm coverage and ventilated mesh cooling. Perfect for goalkeepers, cricket fielders, and high-sweat training.',
    features: 'Full-body airflow mesh keeps core body temp regulated | Elasticated wrist cuffs keep sleeves locked during throws | Flatlock non-chafing seam engineering | Vibrant non-fading team colors',
    imageUrl: '/products/rs/rs-prod-20.jpg'
  },
  {
    name: 'RS round neck half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 420,
    mrp: 620,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Round Neck Half Sleeves Jersey in Airmesh is built for peak training and fast-paced matches. Perforated knit allows continuous ventilation for zero sweat retention.',
    features: 'Hyper-breathable Airmesh knit construction | Stretch ribbed crew neck resists sagging | Ultra-fast drying sports technology | Custom team logo & player name ready',
    imageUrl: '/products/rs/rs-prod-36.jpg'
  },

  // ── DOTKNIT JERSEYS ─────────────────────────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 450,
    mrp: 649,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'Dotknit',
    description: 'RS Collar Full Sleeves Jersey in Dotknit is the most popular match-day jersey for club cricketers across India. The honeycomb dot structure pulls sweat outwards where it evaporates rapidly.',
    features: 'Micro-dot textured knit pulls sweat away from skin | Full sleeves guard arms from turf scratches | Reinforced collar placket resists curling | Vibrant digital team crest printing',
    imageUrl: '/products/rs/rs-prod-26.jpg'
  },
  {
    name: 'RS collar half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 420,
    mrp: 620,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'Dotknit',
    description: 'RS Collar Half Sleeves Jersey in Dotknit provides great value and reliable match-day performance. Breathable dotknit yarn ensures cool comfort across 50 overs.',
    features: 'Proven Dotknit athletic yarn | Crisp structured collar stays sharp | Durable lock-stitch seam construction | Full team custom sublimation available',
    imageUrl: '/products/rs/rs-prod-35.jpg'
  },
  {
    name: 'RS round neck full sleevs tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 370,
    mrp: 570,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'Dotknit',
    description: 'RS Round Neck Full Sleeves Jersey in Dotknit is a multi-sport training top offering full arm coverage with breathable dot-knit moisture regulation.',
    features: 'Comfortable round neck with flexible rib | Full sleeves for sun defense and turf protection | Sweat-wicking Dotknit mesh structure | Custom squad number & name printing ready',
    imageUrl: '/products/rs/rs-prod-20.jpg'
  },
  {
    name: 'RS round neck half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 350,
    mrp: 550,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'Dotknit',
    description: 'RS Round Neck Half Sleeves Jersey in Dotknit is our popular value match tee. Light, comfortable, and tough enough for daily academy training and school sports.',
    features: 'Value-packed Dotknit performance fabric | Quick-dry and anti-microbial finish | Ergonomic athletic crew neck | High-clarity sublimation team printing',
    imageUrl: '/products/rs/rs-prod-36.jpg'
  },

  // ── FUSION JERSEYS ──────────────────────────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 470,
    mrp: 670,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'FUSION',
    description: 'RS Collar Full Sleeves Jersey in Fusion fabric pairs a silky smooth sublimated front panel with high-airflow micro-mesh sleeves and back for hybrid cooling performance.',
    features: 'Dual-fabric Fusion construction: smooth graphic front + airflow back | Full sleeve coverage with reinforced cuffs | Smart polo collar with buttons | Non-fade tournament graphics',
    imageUrl: '/products/rs/rs-prod-30.jpg'
  },
  {
    name: 'RS collar half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 450,
    mrp: 650,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'FUSION',
    description: 'RS Collar Half Sleeves Jersey in Fusion fabric offers sleek style and targeted heat dissipation. Engineered specifically for professional cricket clubs and tournament leagues.',
    features: 'Targeted cooling panels across upper back and underarms | Clean athletic collared silhouette | Color-rich sublimation never peels or washes out | Custom player name & number ready',
    imageUrl: '/products/rs/rs-prod-29.jpg'
  },
  {
    name: 'RS round neck full sleevs tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 410,
    mrp: 610,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'FUSION',
    description: 'RS Round Neck Full Sleeves Jersey in Fusion combines hybrid airflow paneling with a relaxed crew neck and full sleeve turf protection.',
    features: 'Hybrid airflow ventilation panels | Complete sun and slide arm coverage | Soft stretch crew neck | Ultra-sharp digital sublimation colors',
    imageUrl: '/products/rs/rs-prod-20.jpg'
  },
  {
    name: 'RS round neck half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 390,
    mrp: 590,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'FUSION',
    description: 'RS Round Neck Half Sleeves Jersey in Fusion offers lightweight agility and modern athletic aesthetics. Engineered for cricket, football, and athletic training.',
    features: 'Lightweight Fusion hybrid fabric | Instant sweat dissipation | Freedom of arm and shoulder movement | Full team crest & numbering available',
    imageUrl: '/products/rs/rs-prod-29.jpg'
  },

  // ── JACQUARD JERSEYS ────────────────────────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 580,
    mrp: 780,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD',
    description: 'RS Collar Full Sleeves Jersey in Jacquard features a structured pro textured weave (210 GSM) that gives team kits an elite, international match-grade presence.',
    features: 'Elite Jacquard textured weave fabric (210 GSM) | Rich 3D depth in sublimation colors | Full sleeves protect from sun & turf abrasions | Premium structured athletic collar',
    imageUrl: '/products/rs/rs-prod-62.jpg'
  },
  {
    name: 'RS collar half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 550,
    mrp: 750,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD',
    description: 'RS Collar Half Sleeves Jersey in Jacquard delivers premium structured drape, rich color saturation, and outstanding durability for premier club tournaments.',
    features: 'Textured Jacquard weave maintains crisp tailored fit | Breathable geometric micro-channels | Sharp collared neckline with button placket | Full customization with club crest & names',
    imageUrl: '/products/rs/rs-prod-59.jpg'
  },
  {
    name: 'RS round neck full sleevs tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 470,
    mrp: 570,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD',
    description: 'RS Round Neck Full Sleeves Jersey in Jacquard combines the luxurious textured weave of Jacquard with a sporty crew neck and complete arm coverage.',
    features: 'Jacquard knit texture elevates tournament kit aesthetics | Full sleeve length protects against slides | Flexible round neck ribbed collar | Permanent digital sublimation prints',
    imageUrl: '/products/rs/rs-prod-59.jpg'
  },
  {
    name: 'RS round neck half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 450,
    mrp: 550,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD',
    description: 'RS Round Neck Half Sleeves Jersey in Jacquard delivers elite textured fabric with casual crew-neck comfort. Perfect for multisport matches and team travel.',
    features: 'Textured geometric Jacquard weave | Supreme moisture absorption and airflow | Athletic regular fit | Custom club crest and roster printing',
    imageUrl: '/products/rs/rs-prod-59.jpg'
  },

  // ── JACQUARD LITE JERSEYS ───────────────────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 620,
    mrp: 820,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD LITE',
    description: 'RS Collar Full Sleeves Jersey in Jacquard Lite is our top-tier pro match jersey. Combines the luxurious textured weave of Jacquard with featherlight air-channel technology for unmatched comfort.',
    features: 'Flagship Jacquard Lite lightweight pro weave | Maximum airflow through engineered micro-textures | Full sleeve sun and turf abrasion defense | Tailored collar with concealed placket',
    imageUrl: '/products/rs/rs-prod-57.jpg'
  },
  {
    name: 'RS collar half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 600,
    mrp: 800,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD LITE',
    description: 'RS Collar Half Sleeves Jersey in Jacquard Lite offers state-of-the-art match-day tailoring. Ultra-light, textured, and engineered for high-stakes cricket tournaments.',
    features: 'Featherweight Jacquard Lite weave reduces garment weight | Superior capillary action wicks perspiration instantly | Crisp athletic polo collar | Complete custom squad printing included',
    imageUrl: '/products/rs/rs-prod-57.jpg'
  },
  {
    name: 'RS round neck full sleevs tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 550,
    mrp: 750,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD LITE',
    description: 'RS Round Neck Full Sleeves Jersey in Jacquard Lite combines the featherlight textured weave of Jacquard Lite with comfortable crew-neck fit and full-arm coverage.',
    features: 'Engineered lightweight Jacquard Lite knit | Full sleeve protection without heavy weight | Stretch ribbed round collar | Ultra-vibrant digital sublimation graphics',
    imageUrl: '/products/rs/rs-prod-58.jpg'
  },
  {
    name: 'RS round neck half sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 520,
    mrp: 720,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'JACQUARD LITE',
    description: 'RS Round Neck Half Sleeves Jersey in Jacquard Lite delivers ultra-light, feather-weight comfort with high-end textured fabric appeal for elite athletic teams.',
    features: 'Super-lightweight Jacquard Lite engineered fabric | Instant sweat evaporation keeps athletes light | Non-restrictive athletic crew neck | Custom player name & numbers ready',
    imageUrl: '/products/rs/rs-prod-58.jpg'
  },

  // ── LOWERS ──────────────────────────────────────────────────────────────────────
  {
    name: 'RS lower plain',
    category: 'jerseys',
    subcategory: 'Lower',
    price: 400,
    mrp: 600,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'DAIGONAL , WAFFEL , LYCRA',
    description: 'RS Plain Athletic Lower is built for high-intensity cricket practice, gym workouts, and team travel. Features diagonal waffle textured stretch fabric with deep zippered phone pockets and tapered ankle cuffs.',
    features: 'Diagonal waffle texture with 4-way stretch flex | Deep zippered security side pockets | Wide anti-roll waistband with interior flat drawstring | Reinforced crotch gusset prevents tears during slides',
    imageUrl: '/products/rs/rs-prod-04.jpg'
  },
  {
    name: 'RS LOWER SUBLIMATION',
    category: 'jerseys',
    subcategory: 'Lower',
    price: 550,
    mrp: 750,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'DAIGONAL , WAFFEL , LYCRA',
    description: 'RS Sublimation Athletic Lower features vibrant custom sublimated team side panels and calf stripes. Engineered with durable waffle lycra for unmatched durability, elasticity, and breathability.',
    features: 'High-definition custom team sublimation side panels | Textured diagonal waffle knit for quick sweat evaporation | Tapered slim athletic silhouette with ankle zips | Scratch-resistant fabric built for diving and sliding',
    imageUrl: '/products/rs/rs-prod-33.jpg'
  },

  // ── POLO & SLEEVELESS TSHIRTS ────────────────────────────────────────────────────
  {
    name: 'RS matty polo tshirt',
    category: 'jerseys',
    subcategory: 'Tshirt',
    price: 300,
    mrp: 499,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'POLO',
    description: 'RS Matty Polo T-Shirt combines classic collared elegance with breathable honeycomb matty knit. Perfect for coaches, management, team travel, and corporate athletic wear.',
    features: 'Honeycomb matty knit provides superior breathability | Ribbed collar and sleeve bands maintain shape after washes | 3-button front placket with reinforced stitching | Fade-resistant reactive dye colors',
    imageUrl: '/products/rs/rs-prod-55.jpg'
  },
  {
    name: 'RS SLEVLESS TSHIRT',
    category: 'jerseys',
    subcategory: 'Tshirt',
    price: 350,
    mrp: 499,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'Dotknit',
    description: 'RS Sleeveless Performance T-Shirt (Gym & Training Vest) is engineered for maximum upper-body ventilation during grueling gym sets, nets training, and intense workout drills.',
    features: 'Featherweight dotknit micro-mesh promotes 360° airflow | Deep cut armholes for unrestricted shoulder mobility | Flatlock non-chafing seams prevent skin friction | Rapid sweat-dry cooling action',
    imageUrl: '/products/rs/rs-prod-40.jpg'
  }
]

// Convert to SheetJS format
const rows = remainingProducts.map((p) => ({
  'Name*': p.name,
  'Category*': p.category,
  'Subcategory': p.subcategory,
  'Price*': p.price,
  'MRP': p.mrp,
  'Stock': p.stock,
  'Sizes': p.sizes,
  'Colors': p.colors,
  'Fabric': p.fabric,
  'Description': p.description,
  'Features': p.features,
  'ImageURL': p.imageUrl
}))

const wb = xlsx.utils.book_new()
const ws = xlsx.utils.json_to_sheet(rows)

// Set column widths
ws['!cols'] = [
  { wch: 35 }, // Name*
  { wch: 15 }, // Category*
  { wch: 18 }, // Subcategory
  { wch: 10 }, // Price*
  { wch: 10 }, // MRP
  { wch: 8 },  // Stock
  { wch: 22 }, // Sizes
  { wch: 28 }, // Colors
  { wch: 30 }, // Fabric
  { wch: 75 }, // Description
  { wch: 80 }, // Features
  { wch: 55 }  // ImageURL
]

xlsx.utils.book_append_sheet(wb, ws, 'RemainingProducts')

const outRoot = path.join(__dirname, '..', 'Rishikar_Products_Remaining_33_to_56.xlsx')
const outPublic = path.join(__dirname, '..', 'frontend', 'public', 'Rishikar_Products_Remaining_33_to_56.xlsx')
const outDist = path.join(__dirname, '..', 'frontend', 'dist', 'Rishikar_Products_Remaining_33_to_56.xlsx')

xlsx.writeFile(wb, outRoot)
xlsx.writeFile(wb, outPublic)
if (fs.existsSync(path.dirname(outDist))) {
  xlsx.writeFile(wb, outDist)
}

console.log(`Successfully generated ${remainingProducts.length} remaining products (items 33 to 56) in:`)
console.log(`1. ${outRoot}`)
console.log(`2. ${outPublic}`)
console.log(`3. ${outDist}`)

