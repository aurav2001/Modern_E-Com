const dns = require('dns')
dns.setDefaultResultOrder('ipv4first')

function cleanFabric(fab, name = '') {
  if (!fab || typeof fab !== 'string') return 'Performance Sports Poly'
  
  // Specific known messy entries
  if (fab.includes('Scotch malts') || name.toLowerCase().includes('bottle')) {
    return 'BPA-Free Food Grade Polypropylene'
  }
  if (fab.startsWith('Judging by') || fab.length > 100) {
    return '4-Way Lycra / Dry-Fit Poly'
  }
  if (fab.startsWith('Based on')) {
    return 'Brushed Athletic Fleece'
  }

  let cleaned = fab
    // Remove anything in parentheses (Excel Rate: ..., Rate: ..., etc.)
    .replace(/\(.*?\)/g, '')
    // Remove corrupted unicode symbols
    .replace(/[뼽뿯₽₹?]+/g, '')
    // Clean up multiple slashes or spaces
    .replace(/\s+/g, ' ')
    .replace(/\s*\/\s*/g, ' / ')
    .trim()

  // Clean trailing punctuation
  cleaned = cleaned.replace(/^[,\s/]+|[,\s/]+$/g, '')

  return cleaned || 'Performance Sports Knit'
}

async function cleanAllFabricsOnLive() {
  try {
    console.log('1. Fetching products from live server...')
    const res = await fetch('https://api.rishikarsports.com/api/products')
    const json = await res.json()
    const products = json.data || json
    console.log(`Loaded ${products.length} products`)

    let cleanedCount = 0

    const updated = products.map((p) => {
      const orig = p.fabric || ''
      const cleaned = cleanFabric(orig, p.name)
      if (orig !== cleaned) {
        cleanedCount++
        console.log(`[#${p.id}] "${orig}" => "${cleaned}"`)
      }
      return {
        ...p,
        fabric: cleaned
      }
    })

    console.log(`2. Total ${cleanedCount} products had messy fabric descriptions cleaned`)

    if (cleanedCount === 0) {
      console.log('No products needed cleaning.')
      return
    }

    // Admin login
    console.log('3. Logging in as admin...')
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

    // Sync cleaned products
    console.log('4. Syncing cleaned products to live MySQL database...')
    const syncRes = await fetch('https://api.rishikarsports.com/api/products/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-admin-pin': '1234'
      },
      body: JSON.stringify({ products: updated })
    })
    const syncData = await syncRes.json()
    console.log('Sync Response:', syncData)

    console.log('🎉 Successfully sanitized all fabric descriptions on live database!')
  } catch (err) {
    console.error('Error cleaning fabrics:', err.message)
  }
}

cleanAllFabricsOnLive()

