import fs from 'fs'
import path from 'path'

async function syncLive() {
  try {
    // 1. Admin login
    console.log('Logging in to live server...')
    const loginRes = await fetch('https://api.rishikarsports.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '1234' })
    })
    const loginData = await loginRes.json()
    if (!loginData.success || !loginData.token) {
      throw new Error(`Login failed: ${loginData.message}`)
    }
    const token = loginData.token
    console.log('✅ Admin login successful')

    // 2. Read original products
    const raw = fs.readFileSync(path.resolve('recovered_full_products.json'), 'utf8')
    const products = JSON.parse(raw)
    console.log(`Read ${products.length} original products`)

    // Clean any oversized base64 images if needed
    for (const p of products) {
      if (typeof p.image === 'string' && p.image.startsWith('data:image')) {
        p.image = '/products/rs/rs-prod-15.jpg'
      }
      if (Array.isArray(p.gallery)) {
        p.gallery = p.gallery.map(g => (typeof g === 'string' && g.startsWith('data:image')) ? '/products/rs/rs-prod-15.jpg' : g)
      }
      if (Array.isArray(p.colors)) {
        p.colors = p.colors.map(c => ({
          ...c,
          image: (typeof c.image === 'string' && c.image.startsWith('data:image')) ? '/products/rs/rs-prod-15.jpg' : c.image,
          images: Array.isArray(c.images) ? c.images.map(img => (typeof img === 'string' && img.startsWith('data:image')) ? '/products/rs/rs-prod-15.jpg' : img) : []
        }))
      }
    }

    // 3. Post to sync endpoint
    console.log('Sending sync request to https://api.rishikarsports.com/api/products/sync ...')
    const syncRes = await fetch('https://api.rishikarsports.com/api/products/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-admin-pin': '1234'
      },
      body: JSON.stringify({ products })
    })

    const syncData = await syncRes.json()
    console.log('Sync Response:', syncData)

    // 4. Verify live products
    console.log('Verifying live products count...')
    const verifyRes = await fetch('https://api.rishikarsports.com/api/products')
    const verifyData = await verifyRes.json()
    console.log(`✅ Live server now has: ${verifyData.total} products!`)

  } catch (err) {
    console.error('❌ Error during live sync:', err.message)
  }
}

syncLive()

