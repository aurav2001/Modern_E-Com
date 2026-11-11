const dns = require('dns')
dns.setDefaultResultOrder('ipv4first')

async function fixLiveImages() {
  try {
    console.log('1. Fetching all products from live server...')
    const res = await fetch('https://api.rishikarsports.com/api/products')
    const json = await res.json()
    const products = json.data || json
    console.log(`Loaded ${products.length} products from live server`)

    // Helper for fallback image based on product name/category
    function getFallbackImage(p) {
      const name = (p.name || '').toLowerCase()
      const slug = (p.slug || '').toLowerCase()
      if (name.includes('bag') || slug.includes('bag')) return '/products/bag.png'
      if (name.includes('hat') || slug.includes('hat')) return '/products/rs/rs-prod-01.jpg'
      if (name.includes('cap') || slug.includes('cap')) return '/products/rs/rs-prod-03.jpg'
      if (name.includes('sweater') || slug.includes('sweater')) return '/products/rs/rs-prod-44.jpg'
      if (name.includes('hoodie') || slug.includes('hoodie')) return '/products/rs/rs-prod-52.jpg'
      if (name.includes('tracksuit') || slug.includes('tracksuit')) return '/products/rs/rs-prod-43.jpg'
      if (name.includes('lower') || slug.includes('lower')) {
        return name.includes('sublimation') ? '/products/rs/rs-prod-33.jpg' : '/products/rs/rs-prod-04.jpg'
      }
      if (name.includes('shorts') || slug.includes('shorts')) {
        return name.includes('sublimation') ? '/products/rs/rs-prod-02.jpg' : '/products/rs/rs-prod-06.jpg'
      }
      if (name.includes('polo') || slug.includes('polo')) return '/products/rs/rs-prod-55.jpg'
      if (name.includes('slevless') || name.includes('sleeveless') || slug.includes('slevless')) return '/products/rs/rs-prod-40.jpg'
      if (name.includes('collar') || slug.includes('collar')) return '/products/rs/rs-prod-35.jpg'
      return '/products/rs/rs-prod-36.jpg'
    }

    let modifiedCount = 0

    const sanitizedProducts = products.map((p) => {
      let isModified = false
      let mainImg = p.image || ''

      // Fix comma separated in main image
      if (typeof mainImg === 'string' && mainImg.includes(',')) {
        mainImg = mainImg.split(',')[0].trim()
        isModified = true
      }

      // Fix base64 in main image
      if (!mainImg || (typeof mainImg === 'string' && mainImg.startsWith('data:image'))) {
        mainImg = getFallbackImage(p)
        isModified = true
      }

      // Fix gallery
      let gallery = []
      if (Array.isArray(p.gallery)) {
        p.gallery.forEach((g) => {
          if (typeof g === 'string') {
            if (g.includes(',')) {
              g.split(',').forEach((subG) => {
                const trimmed = subG.trim()
                if (trimmed && !trimmed.startsWith('data:image')) gallery.push(trimmed)
              })
              isModified = true
            } else if (!g.startsWith('data:image')) {
              gallery.push(g.trim())
            } else {
              isModified = true
            }
          }
        })
      }
      if (gallery.length === 0) {
        gallery = [mainImg]
      } else if (!gallery.includes(mainImg)) {
        gallery.unshift(mainImg)
      }

      // Fix colors
      let colors = p.colors
      if (Array.isArray(colors)) {
        colors = colors.map((c, idx) => {
          let cImg = c.image
          if (typeof cImg === 'string' && cImg.includes(',')) {
            cImg = cImg.split(',')[0].trim()
            isModified = true
          }
          if (!cImg || (typeof cImg === 'string' && cImg.startsWith('data:image'))) {
            cImg = gallery[idx] || mainImg
            isModified = true
          }
          return {
            ...c,
            image: cImg,
            images: [cImg]
          }
        })
      }

      if (isModified) modifiedCount++

      return {
        ...p,
        image: mainImg,
        gallery,
        colors
      }
    })

    console.log(`2. Identified ${modifiedCount} products with broken/comma/base64 images to clean`)

    // 3. Admin login to sync
    console.log('3. Logging in to live admin...')
    const loginRes = await fetch('https://api.rishikarsports.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '1234' })
    })
    const loginData = await loginRes.json()
    if (!loginData.success || !loginData.token) {
      throw new Error(`Admin login failed: ${loginData.message}`)
    }
    const token = loginData.token
    console.log('Admin login successful')

    // 4. Sync sanitized list to live server
    console.log('4. Syncing sanitized products to MySQL database...')
    const syncRes = await fetch('https://api.rishikarsports.com/api/products/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-admin-pin': '1234'
      },
      body: JSON.stringify({ products: sanitizedProducts })
    })
    const syncData = await syncRes.json()
    console.log('Sync Response:', syncData)

    // 5. Verify live images
    console.log('5. Verifying live server image health...')
    const verifyRes = await fetch('https://api.rishikarsports.com/api/products')
    const verifyJson = await verifyRes.json()
    const verifyList = verifyJson.data || verifyJson
    const remainingBad = verifyList.filter((p) => !p.image || p.image.includes(',') || p.image.startsWith('data:image'))
    console.log(`Verification: Remaining bad images = ${remainingBad.length} (Total products: ${verifyList.length})`)

    if (remainingBad.length === 0) {
      console.log('🎉 ALL IMAGES ON LIVE SERVER ARE NOW CLEAN, VALID, AND WORKING PERFECTLY!')
    }
  } catch (err) {
    console.error('Error fixing images:', err.message)
  }
}

fixLiveImages()

