const xlsx = require('xlsx')
const fs = require('fs')
const path = require('path')

const products = JSON.parse(fs.readFileSync(path.resolve('backend/data/products.json'), 'utf8')).slice(0, 56)

const headers = [
  'Name*', 'Category*', 'Subcategory', 'Price*', 'MRP', 'Stock', 'Sizes', 'Colors', 'Fabric', 'Description', 'ImageURL'
]

const rows = products.map(p => [
  p.name,
  p.categories[0] || 'jerseys',
  p.subs[0] || '',
  p.price,
  p.mrp,
  p.stock,
  p.sizes.join(', '),
  p.colors.map(c => c.name).join(', '),
  p.fabric,
  p.description,
  p.image
])

const ws = xlsx.utils.aoa_to_sheet([headers, ...rows])
ws['!cols'] = [
  { wch: 35 }, // Name
  { wch: 15 }, // Category
  { wch: 20 }, // Subcategory
  { wch: 10 }, // Price
  { wch: 10 }, // MRP
  { wch: 10 }, // Stock
  { wch: 22 }, // Sizes
  { wch: 25 }, // Colors
  { wch: 25 }, // Fabric
  { wch: 60 }, // Description
  { wch: 32 }  // ImageURL
]

const wb = xlsx.utils.book_new()
xlsx.utils.book_append_sheet(wb, ws, 'Products')
xlsx.writeFile(wb, path.resolve('frontend/public/rishikar_products_added_list.xlsx'))
xlsx.writeFile(wb, path.resolve('Rishikar_Products_Added_List.xlsx'))

console.log('✅ Excel file generated: frontend/public/rishikar_products_added_list.xlsx')

