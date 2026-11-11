const fs = require('fs')
const path = require('path')
const xlsx = require('xlsx')

const products = [
  // ── 1. BAGS (Accessories) ──────────────────────────────────────────────────────────
  {
    name: 'RS BAG PACK PRO',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 1500,
    mrp: 1900,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Heavy-Duty 600D Cordura Nylon',
    description: 'RS Bag Pack Pro is engineered for competitive cricketers and athletes who require heavy-duty storage with maximum protection. Features a dedicated shoe compartment, padded interior laptop sleeve, reinforced helmet cradle, and airflow-cushioned back padding for comfortable carrying.',
    features: 'Water-resistant 600D Cordura nylon construction | Separate ventilated bottom shoe tunnel | Padded shoulder harness with sternum support | Heavy-duty dual-direction SBS zippers | Exterior mesh bottle holders | Custom team logo & player number printing available',
    imageUrl: '/products/bag.png, /products/rs/rs-prod-10.jpg'
  },
  {
    name: 'RS BAG PACK LITE',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 1300,
    mrp: 1700,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Lightweight Water-Repellent Micro-Poly',
    description: 'RS Bag Pack Lite provides sleek, lightweight everyday carrying for coaching, gym, and academy sessions. Combines streamlined silhouette with spacious dual compartments to comfortably hold training apparel, footwear, and accessories.',
    features: 'Feather-light aerodynamic profile | Cushioned ergonomic shoulder straps | Dual zippered compartments + quick-access front pocket | Water-resistant inner PU lining | Custom club crest personalization available',
    imageUrl: '/products/bag.png, /products/rs/rs-prod-11.jpg'
  },
  {
    name: 'RS BAG PACK',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 1100,
    mrp: 1500,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Durable Athletic Polyester',
    description: 'RS Bag Pack Standard is the reliable daily athletic backpack built for academy players and school sports. Features a rugged main cavity, reinforced abrasion-resistant base, and breathable mesh back.',
    features: 'High-density tear-resistant poly fabric | Reinforced bottom panel for ground durability | Padded top carry handle + adjustable shoulder straps | Custom team name print ready',
    imageUrl: '/products/bag.png'
  },
  {
    name: 'RS kit bag pro',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 5500,
    mrp: 7000,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Ultra-Heavyweight 1680D Ballistic Nylon',
    description: 'RS Kit Bag Pro is our flagship full-size tournament wheelie cricket bag built for senior cricketers. Holds 3–4 bats, full batting pads, multiple gloves, helmets, footwear, and wicket-keeping gear with all-terrain tractor wheels.',
    features: 'Pro-tier 1680D Ballistic waterproof nylon | Triple bat cave with thermo-guard temperature protection | Heavy-duty tractor all-terrain wheels with skid rails | Separate ventilated wet-shoe & soiled kit compartment | Custom academy & player embroidery support',
    imageUrl: '/products/bag.png, /products/rs/rs-prod-10.jpg'
  },
  {
    name: 'RS kit bag lite',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 4500,
    mrp: 6000,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Heavy-Duty 900D Ripstop Poly',
    description: 'RS Kit Bag Lite is a spacious, agile wheelie cricket bag designed for club and district players. Easily accommodates full individual cricket gear while keeping total weight manageable for easy travel.',
    features: 'Rugged 900D ripstop fabric with weatherproofing | Dual bat sleeves + external equipment pockets | Smooth rolling inline bearing wheels with protective bumpers | Padded carry handle and pull strap | Custom team branding available',
    imageUrl: '/products/bag.png'
  },
  {
    name: 'RS kit bag',
    category: 'Accessories',
    subcategory: 'BAG',
    price: 3500,
    mrp: 5000,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Tough 600D Polyester Duffle Construction',
    description: 'RS Kit Bag Standard offers generous full-kit capacity with convertible wheelie or shoulder carry straps. Ideal for junior and academy players needing reliable, durable cricket gear transport.',
    features: 'Generous central cavity fits pads, helmet, and gloves | Side bat pocket with secure zip | Heavy-duty reinforced base | Twin heavy webbed carry handles',
    imageUrl: '/products/bag.png'
  },

  // ── 2. CAPS & HATS (Accessories) ──────────────────────────────────────────────────
  {
    name: 'RS cap with logo',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 300,
    mrp: 400,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: '100% Breathable Micro-Poly Twill',
    description: 'RS Cap with Logo is our classic 6-panel athletic sports cap featuring 3D raised team crest embroidery, curved sun-visor, and moisture-absorbing inner sweatband. Perfect for cricket match-days and training under direct sun.',
    features: 'High-density 3D team logo embroidery | 6-panel structured crown with stitched ventilation eyelets | Pre-curved stiff visor for glare protection | Internal moisture-wicking anti-sweat terry band | Adjustable velcro / snapback closure',
    imageUrl: '/products/rs/rs-prod-03.jpg, /products/cap.png'
  },
  {
    name: 'RS cap with name',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 300,
    mrp: 400,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: '100% Breathable Micro-Poly Twill',
    description: 'RS Cap with Name is personalized with precision player name or club initials. Designed for individual player identity and tournament squads with supreme comfort and sun shade.',
    features: 'Custom personalized player name print/embroidery | Lightweight quick-dry athletic poly fabric | Soft interior sweatband prevents irritation | Fully adjustable fit for all head sizes',
    imageUrl: '/products/rs/rs-prod-09.jpg, /products/rs/rs-prod-03.jpg'
  },
  {
    name: 'RS cap with name and logo',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 350,
    mrp: 450,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Premium Structured Poly Twill',
    description: 'RS Cap with Name and Logo is the full custom team cap featuring your official club crest on front and player name or roster number on side/back. The standard choice for cricket tournament teams and sports clubs.',
    features: 'Dual customization: Front team logo + side/back player name | 3D embroidery & sublimation detailing | Breathable eyelets for continuous airflow | Pro-style athletic curved peak',
    imageUrl: '/products/rs/rs-prod-03.jpg, /products/rs/rs-prod-09.jpg'
  },
  {
    name: 'RS Hat with name',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 310,
    mrp: 410,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'Heavy UV-Treated Athletic Cotton-Twill',
    description: 'RS Cricket Sun Hat with Name features a 360-degree wide protective brim engineered to shield players and umpires from harsh summer sun. Custom printed or embroidered with player name or initials.',
    features: '360° wide brim offers complete UV face & neck coverage | Adjustable chin drawstring cord with quick-toggle stop | Contrast ventilation side grommets | Customized player name personalization',
    imageUrl: '/products/rs/rs-prod-01.jpg, /products/rs/rs-prod-54.jpg'
  },
  {
    name: 'RS hat with logo',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 310,
    mrp: 410,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'UV-Treated Heavy Athletic Twill',
    description: 'RS Cricket Sun Hat with Logo is the quintessential test-cricket style floppy hat featuring your club emblem embroidered cleanly on the front crown.',
    features: 'Embroidered official club / tournament logo | Wide reinforced brim retains stiff shape even in wind | Soft absorbent inner sweat headband | Pitch-tested sun defense',
    imageUrl: '/products/rs/rs-prod-54.jpg, /products/rs/rs-prod-01.jpg'
  },
  {
    name: 'RS hat with logo and name',
    category: 'Accessories',
    subcategory: 'CAP',
    price: 360,
    mrp: 460,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'UV-Treated Heavy Athletic Twill',
    description: 'RS Cricket Sun Hat with Logo and Name provides complete custom identity for tournament squads. Features the club crest proudly on front and individual player name on side.',
    features: 'Dual front crest + side player name customization | Stiffened wide brim resists sagging | Heavy-duty toggle chin cord stays secure during wind | Breathable crown ventilation eyelets',
    imageUrl: '/products/rs/rs-prod-01.jpg, /products/rs/rs-prod-54.jpg'
  },

  // ── 3. WINTERWEAR & SWEATERS (Accessories / Teamwear) ─────────────────────────────
  {
    name: 'RS full sweater',
    category: 'Accessories',
    subcategory: 'Sweater',
    price: 1400,
    mrp: 1800,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'NS LYCRA',
    description: 'RS Full Sweater is a performance winter athletic knit designed for chilly early morning cricket fixtures and training sessions. Features comfortable full sleeves, ribbed cuffs, and wind-resistant thermal insulation.',
    features: 'NS Lycra thermal insulation with soft fleece inner touch | Ribbed stretch collar, cuffs, and hem retain heat | Flexible athletic stretch allows full bowling & batting motion | Colorfast team striping & custom embroidery ready',
    imageUrl: '/products/rs/rs-prod-44.jpg, /products/jacket.png'
  },
  {
    name: 'RS half sweater',
    category: 'Accessories',
    subcategory: 'Sweater',
    price: 1100,
    mrp: 1500,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'NS LYCRA',
    description: 'RS Half Sweater (Cricket Slipover Vest) delivers core body warmth while leaving arms completely free for effortless bowling actions and boundary fielding.',
    features: 'Classic athletic V-neck sleeveless slipover design | Thermal heat-retaining core with NS Lycra stretch | Contrast team cable/piping details available | Unrestricted shoulder and arm rotation',
    imageUrl: '/products/rs/rs-prod-44.jpg, /products/jacket.png'
  },
  {
    name: 'RS hooddies',
    category: 'Accessories',
    subcategory: 'HOODDIES',
    price: 1300,
    mrp: 1700,
    stock: 100,
    sizes: 'Free Size',
    colors: 'Navy Blue, Black, White',
    fabric: 'NS LYCRA',
    description: 'RS Athletic Pullover Hoodie offers modern casual street styling with athletic performance fleece. Features a drawstring hood, kangaroo front pouch pocket, and sublimated team accents.',
    features: 'Brushed fleece interior provides cozy insulation | Adjustable double-layer drawstring hood | Front kangaroo pouch warming pocket | Ribbed athletic waist and cuffs | Sublimated / printed team crest customization',
    imageUrl: '/products/rs/rs-prod-52.jpg, /products/rs/rs-prod-45.jpg, /products/hoodie.png'
  },

  // ── 4. SHORTS PLAIN (Accessories / Teamwear) ──────────────────────────────────────
  {
    name: 'RS SHORTS PLAIN',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 320,
    mrp: 420,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: '4 WAY LYCRA',
    description: 'RS Plain Sports Shorts in premium 4-Way Lycra offer elite elasticity and shape-recovery for athletes. Allows unrestricted lunges, sprint transitions, and training drills with zero pull.',
    features: 'High-stretch 4-way Lycra athletic fabric | Deep side pockets for tennis balls or smartphone | Elasticated waistband with interior drawstring | Reinforced crotch gusset prevents seam splits',
    imageUrl: '/products/rs/rs-prod-08.jpg, /products/rs/rs-prod-06.jpg, /products/shorts.png'
  },
  {
    name: 'RS SHORTS PLAIN',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 300,
    mrp: 400,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Plain Sports Shorts in Airmesh feature breathable micro-pore knit structure for maximum continuous airflow during intense summer matches and training.',
    features: 'Continuous micro-ventilation Airmesh knit | Rapid moisture dispersion keeps you sweat-free | Featherweight feel reduces match fatigue | Dual side pockets + elastic waistband',
    imageUrl: '/products/rs/rs-prod-07.jpg, /products/rs/rs-prod-06.jpg, /products/shorts.png'
  },
  {
    name: 'RS SHORTS PLAIN',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 250,
    mrp: 350,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'DOTKNIT',
    description: 'RS Plain Sports Shorts in Dotknit feature a honeycomb sweat-wicking knit texture that excels in durability, daily academy practice, and multi-sport usage.',
    features: 'Honeycomb Dotknit sweat-wicking yarn | High abrasion resistance against slide friction | Non-cling athletic drape | Secure interior waist drawstring',
    imageUrl: '/products/rs/rs-prod-06.jpg, /products/shorts.png'
  },
  {
    name: 'RS SHORTS PLAIN',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 230,
    mrp: 330,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'PMC',
    description: 'RS Plain Sports Shorts in PMC poly-mesh are lightweight, quick-drying shorts engineered for speed, agility drills, and everyday workout comfort.',
    features: 'Ultra-lightweight PMC poly-mesh fabric | Fast-drying moisture management | Relaxed athletic cut for complete leg movement | Deep side pockets',
    imageUrl: '/products/rs/rs-prod-06.jpg, /products/shorts.png'
  },
  {
    name: 'RS SHORTS PLAIN',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 200,
    mrp: 300,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'SUPERPOLLY',
    description: 'RS Plain Sports Shorts in Superpoly provide rugged, slide-proof durability built to withstand rough academy grounds, physical drills, and daily washing.',
    features: 'Heavy-duty Superpoly tough weave | Scratch-resistant and rip-proof construction | Easy-care fabric dries rapidly | Elastic waist with secure cord',
    imageUrl: '/products/rs/rs-prod-06.jpg, /products/shorts.png'
  },

  // ── 5. SUBLIMATION SHORTS (Accessories / Teamwear) ────────────────────────────────
  {
    name: 'RS SUBLIMATION SHORTS',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 400,
    mrp: 549,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: '4 WAY LYCRA',
    description: 'RS Sublimation Shorts in 4-Way Lycra combine eye-catching custom full-color digital graphics with 4-way dynamic stretch. Colors will never fade, crack, or peel.',
    features: 'High-definition digital sublimation graphics | 4-Way Lycra stretch moves naturally with body | Team crest & sponsor printing included | Contrast side panel designs',
    imageUrl: '/products/rs/rs-prod-02.jpg, /products/rs/rs-prod-08.jpg'
  },
  {
    name: 'RS SUBLIMATION SHORTS',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 350,
    mrp: 499,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'AIRMESH',
    description: 'RS Sublimation Shorts in Airmesh feature vibrant digitally-printed team side graphics paired with hyper-breathable perforated mesh fabric.',
    features: 'Vibrant non-fade digital sublimation | Maximum airflow Airmesh construction | Quick evaporation keeps players cool | Elastic waist with drawcord',
    imageUrl: '/products/rs/rs-prod-07.jpg, /products/rs/rs-prod-02.jpg'
  },
  {
    name: 'RS SUBLIMATION SHORTS',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 300,
    mrp: 449,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'DOTKNIT',
    description: 'RS Sublimation Shorts in Dotknit feature rich sublimation prints on textured honeycomb knit fabric. Built for team matchwear and rigorous tournaments.',
    features: 'Sharp digital team graphics on Dotknit mesh | Superior sweat absorption and fast drying | Tough construction withstands dive friction | Deep dual pockets',
    imageUrl: '/products/rs/rs-prod-05.jpg, /products/rs/rs-prod-02.jpg'
  },
  {
    name: 'RS SUBLIMATION SHORTS',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 280,
    mrp: 399,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'PMC',
    description: 'RS Sublimation Shorts in PMC combine featherlight weight with bright team colors. Great for academy match days and warm-up sessions.',
    features: 'Feather-light PMC fabric with all-over print | High colorfastness under direct sun | Non-restrictive athletic fit | Interior waist cord',
    imageUrl: '/products/rs/rs-prod-02.jpg, /products/rs/rs-prod-05.jpg'
  },
  {
    name: 'RS SUBLIMATION SHORTS',
    category: 'Accessories',
    subcategory: 'SHORTS',
    price: 250,
    mrp: 349,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'SUPERPOLLY',
    description: 'RS Sublimation Shorts in Superpoly offer affordable, tough-as-nails team shorts featuring sublimated side accents and heavy slide-resistant fabric.',
    features: 'Durable Superpoly knit with sublimated accents | Scratch and friction resistant | Easy machine wash care | Elasticated waistband with cord',
    imageUrl: '/products/rs/rs-prod-02.jpg, /products/rs/rs-prod-06.jpg'
  },

  // ── 6. TRACKSUITS (Accessories / Teamwear) ────────────────────────────────────────
  {
    name: 'RS TRACKSUIT PLAIN',
    category: 'Accessories',
    subcategory: 'TRACK SUIT',
    price: 1400,
    mrp: 1800,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'NS LYCRA',
    description: 'RS Plain Tracksuit is a clean, solid 2-piece athletic warm-up suit comprising a full-zip mock-neck jacket and tapered track pant. Built with water-resistant, windproof NS Lycra fabric.',
    features: 'Full-zip jacket with stand collar + matching track pant | Windproof and light shower-resistant NS Lycra shell | Elasticated waistband with interior drawcord | Zippered side pockets on both jacket and pant',
    imageUrl: '/products/rs/rs-prod-04.jpg, /products/rs/rs-prod-43.jpg'
  },
  {
    name: 'RS TRACSUIT SUBLIMATION',
    category: 'Accessories',
    subcategory: 'TRACK SUIT',
    price: 1500,
    mrp: 1900,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'NS LYCRA',
    description: 'RS Sublimation Tracksuit features dynamic multi-color digital sublimated graphics across the jacket chest, sleeves, and pant side panels. Vibrant team look that never fades.',
    features: '100% digital sublimation printing on jacket panels | NS Lycra athletic stretch for comfort on the bench and pitch | Breathable inner mesh lining for moisture dissipation | Custom team crest & sponsor print included',
    imageUrl: '/products/rs/rs-prod-43.jpg, /products/rs/rs-prod-04.jpg'
  },
  {
    name: 'RS TRACKSUIT PREMIUM',
    category: 'Accessories',
    subcategory: 'TRACK SUIT',
    price: 1700,
    mrp: 2100,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: 'NS LYCRA',
    description: 'RS Premium Tracksuit is our flagship travel and presentation tracksuit for state and professional squads. Engineered with bonded micro-stretch fabric, concealed SBS zippers, and sculpted athletic tailoring.',
    features: 'Premium bonded NS Lycra with ultra-smooth exterior | Water-repellent and wind-resistant outer finish | Sculpted ergonomic knee and elbow darting | Concealed ankle zips for easy footwear changes',
    imageUrl: '/products/rs/rs-prod-43.jpg, /products/jacket.png'
  },

  // ── 7. JERSEYS - 4 WAY LYCRA (Jerseys) ───────────────────────────────────────────
  {
    name: 'RS collar full sleeves tshirt',
    category: 'jerseys',
    subcategory: 'cricket-jerseys',
    price: 470,
    mrp: 670,
    stock: 100,
    sizes: 'S, M, L, XL, XXL',
    colors: 'Navy Blue, Black, white',
    fabric: '4 WAY LYCRA',
    description: 'RS Collar Full Sleeves Jersey in 4-Way Lycra delivers maximum sun coverage and athletic compression stretch for cricketers and athletes. Engineered to move with your bowling and batting actions seamlessly.',
    features: '4-Way dynamic stretch Lycra moves with body | Full sleeve design protects arms from turf burns & UV rays | Smart athletic collar with button/zipper placket | Non-fade HD digital sublimation printing',
    imageUrl: '/products/rs/rs-prod-34.jpg, /products/rs/rs-prod-15.jpg'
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
    fabric: '4 WAY LYCRA',
    description: 'RS Collar Half Sleeves Jersey in 4-Way Lycra combines formal collared team presentation with modern athletic 4-way stretch comfort. Perfect for tournament matches and warm-weather fixtures.',
    features: 'Ergonomic half-sleeve athletic cut | Premium collar stays crisp wash after wash | 4-Way Lycra keeps players dry and agile | Full custom name, number & logo printing ready',
    imageUrl: '/products/rs/rs-prod-35.jpg, /products/rs/rs-prod-37.jpg'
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
    fabric: '4 WAY LYCRA',
    description: 'RS Round Neck Half Sleeves Jersey in 4-Way Lycra is built for high-energy match play, football fixtures, and training drills. Features a comfortable rib crew neck with unrestricted torso flex.',
    features: 'Comfortable stretch crew neck ribbing | 4-Way Lycra ensures total shoulder rotation | Quick sweat evaporation technology | High-resolution all-over sublimation prints',
    imageUrl: '/products/rs/rs-prod-36.jpg, /products/rs/rs-prod-39.jpg'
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
    fabric: '4 WAY LYCRA',
    description: 'RS Round Neck Full Sleeves Jersey in 4-Way Lycra provides complete arm coverage with compression flexibility. Ideal for goalkeepers, cricket fielders, and chilly match conditions.',
    features: 'Full sleeve protection with snug athletic wrist cuffs | 4-Way Lycra eliminates resistance during arm swing | Flatlock stitching prevents friction rash | Ultra-vibrant digital colorfast graphics',
    imageUrl: '/products/rs/rs-prod-20.jpg, /products/rs/rs-prod-31.jpg'
  },

  // ── 8. JERSEYS - AIRMESH (Jerseys) ───────────────────────────────────────────────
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
    description: 'RS Collar Full Sleeves Jersey in Airmesh is engineered for long days in high heat. Honeycomb micro-ventilation channels hot air away from the skin while full sleeves shield you from UV sun.',
    features: 'Advanced Airmesh micro-pore knit allows 360° airflow | Full sleeve UV sun and turf abrasion defense | Structured collar with contrast inner tape | Never-fade high-definition team sublimation',
    imageUrl: '/products/rs/rs-prod-15.jpg, /products/rs/rs-prod-17.jpg'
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
    description: 'RS Collar Half Sleeves Jersey in Airmesh is the go-to match jersey for tournament cricket in sweltering conditions. Extremely breathable, feather-light, and fast-drying.',
    features: 'Perforated Airmesh structure keeps body temperature cool | Athletic tailored half sleeve cut | Moisture wicks away in seconds | Custom crest & player numbering included',
    imageUrl: '/products/rs/rs-prod-35.jpg, /products/rs/rs-prod-37.jpg'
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
    description: 'RS Round Neck Full Sleeves Jersey in Airmesh combines crew-neck athletic freedom with maximum mesh breathability and full arm coverage.',
    features: 'Full-body airflow mesh keeps players dry | Snug full sleeve wrist bands stay put during throws | Durable double-stitched hemline | Vibrant fade-proof sublimation colors',
    imageUrl: '/products/rs/rs-prod-20.jpg, /products/rs/rs-prod-19.jpg'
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
    description: 'RS Round Neck Half Sleeves Jersey in Airmesh is designed for high-sweat training and matches. Perforated mesh releases sweat instantly to maintain lightweight comfort.',
    features: 'Hyper-breathable Airmesh knit construction | Non-chafing stretch round neck collar | Quick-dry sports technology | Custom team graphics & roster printing available',
    imageUrl: '/products/rs/rs-prod-36.jpg, /products/rs/rs-prod-39.jpg'
  },

  // ── 9. JERSEYS - DOTKNIT (Jerseys) ───────────────────────────────────────────────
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
    description: 'RS Collar Full Sleeves Jersey in Dotknit is the trusted workhorse jersey for cricket leagues across India. Features dot-knit moisture-control yarn that balances durability with breathability.',
    features: 'Micro-dot textured knit pulls sweat away from skin | Full sleeves guard arms from turf scratches | Reinforced collar placket resists curling | Vibrant digital team crest printing',
    imageUrl: '/products/rs/rs-prod-26.jpg, /products/rs/rs-prod-34.jpg'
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
    imageUrl: '/products/rs/rs-prod-35.jpg, /products/rs/rs-prod-28.jpg'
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
    imageUrl: '/products/rs/rs-prod-20.jpg, /products/rs/rs-prod-23.jpg'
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
    imageUrl: '/products/rs/rs-prod-36.jpg, /products/rs/rs-prod-51.jpg'
  },

  // ── 10. JERSEYS - FUSION (Jerseys) ───────────────────────────────────────────────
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
    imageUrl: '/products/rs/rs-prod-30.jpg, /products/rs/rs-prod-29.jpg'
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
    imageUrl: '/products/rs/rs-prod-29.jpg, /products/rs/rs-prod-35.jpg'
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
    imageUrl: '/products/rs/rs-prod-20.jpg, /products/rs/rs-prod-29.jpg'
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
    imageUrl: '/products/rs/rs-prod-29.jpg, /products/rs/rs-prod-36.jpg'
  },

  // ── 11. JERSEYS - JACQUARD (Jerseys) ─────────────────────────────────────────────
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
    imageUrl: '/products/rs/rs-prod-62.jpg, /products/rs/rs-prod-34.jpg'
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
    imageUrl: '/products/rs/rs-prod-59.jpg, /products/rs/rs-prod-35.jpg'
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
    imageUrl: '/products/rs/rs-prod-59.jpg, /products/rs/rs-prod-20.jpg'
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
    imageUrl: '/products/rs/rs-prod-59.jpg, /products/rs/rs-prod-36.jpg'
  },

  // ── 12. JERSEYS - JACQUARD LITE (Jerseys) ────────────────────────────────────────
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
    imageUrl: '/products/rs/rs-prod-57.jpg, /products/rs/rs-prod-58.jpg'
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
    imageUrl: '/products/rs/rs-prod-57.jpg, /products/rs/rs-prod-35.jpg'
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
    imageUrl: '/products/rs/rs-prod-58.jpg, /products/rs/rs-prod-20.jpg'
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
    imageUrl: '/products/rs/rs-prod-58.jpg, /products/rs/rs-prod-36.jpg'
  },

  // ── 13. LOWERS (Jerseys / Teamwear) ──────────────────────────────────────────────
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
    imageUrl: '/products/rs/rs-prod-04.jpg, /products/rs/rs-prod-53.jpg, /products/pants.png'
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
    imageUrl: '/products/rs/rs-prod-33.jpg, /products/rs/rs-prod-04.jpg'
  },

  // ── 14. POLOS & SLEEVELESS T-SHIRTS (Jerseys / Tshirts) ───────────────────────────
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
    imageUrl: '/products/rs/rs-prod-55.jpg, /products/rs/rs-prod-38.jpg, /products/polo.png'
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
    imageUrl: '/products/rs/rs-prod-40.jpg, /products/rs/rs-prod-41.jpg'
  }
]

// Convert to SheetJS format
const rows = products.map((p) => ({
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

// Set column widths for comfortable editing in Excel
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

xlsx.utils.book_append_sheet(wb, ws, 'Products')

const outRoot = path.join(__dirname, '..', 'Rishikar_Products_Import_Ready.xlsx')
const outPublic = path.join(__dirname, '..', 'frontend', 'public', 'Rishikar_Products_Import_Ready.xlsx')

xlsx.writeFile(wb, outRoot)
xlsx.writeFile(wb, outPublic)

console.log(`Successfully generated ${products.length} products in:`)
console.log(`1. ${outRoot}`)
console.log(`2. ${outPublic}`)

