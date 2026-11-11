import dotenv from 'dotenv'
import path from 'path'
import dns from 'dns'

// Prefer IPv4 first on hosts where IPv6 routes to external gateways (e.g. Razorpay) can stall
if (typeof dns.setDefaultResultOrder === 'function') {
  try {
    dns.setDefaultResultOrder('ipv4first')
  } catch {}
}

const _dirname = typeof __dirname !== 'undefined' ? __dirname : process.cwd()
dotenv.config({ path: path.resolve(_dirname, '.env') })

