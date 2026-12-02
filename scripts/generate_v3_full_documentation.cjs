const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
  Footer,
  PageNumber,
} = require('../frontend/node_modules/docx');

// Design Tokens & Colors
const NAVY = '0E2140';
const ORANGE = 'F5821F';
const BLUE_ACCENT = '1D4ED8';
const DARK_GRAY = '1E293B';
const BODY_GRAY = '334155';
const MUTED_GRAY = '64748B';
const LIGHT_BG = 'F8FAFC';
const ALT_ROW_BG = 'F1F5F9';
const BORDER_COLOR = 'CBD5E1';
const CALLOUT_BG = 'EFF6FF';
const SUCCESS_BG = 'ECFDF5';
const WARN_BG = 'FEF3C7';
const PURPLE_ACCENT = '6B21A8';

function createH1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 420, after: 150 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 28, // 14pt
        color: NAVY,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createH2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 110 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 23, // 11.5pt
        color: ORANGE,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createH3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 80 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 21, // 10.5pt
        color: BLUE_ACCENT,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createP(text, options = {}) {
  return new Paragraph({
    spacing: { before: options.before || 50, after: options.after || 70 },
    alignment: options.align || AlignmentType.LEFT,
    children: [
      new TextRun({
        text,
        font: 'Segoe UI',
        size: options.size || 20, // 10pt
        color: options.color || BODY_GRAY,
        bold: options.bold || false,
        italics: options.italics || false,
      }),
    ],
  });
}

function createBullet(text, boldPrefix = '') {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 40 },
    children: [
      ...(boldPrefix
        ? [
            new TextRun({
              text: boldPrefix + ' ',
              bold: true,
              color: NAVY,
              font: 'Segoe UI',
              size: 20,
            }),
          ]
        : []),
      new TextRun({
        text,
        font: 'Segoe UI',
        size: 20,
        color: BODY_GRAY,
      }),
    ],
  });
}

function createStepBullet(stepNum, stepTitle, stepDesc) {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    children: [
      new TextRun({
        text: `Step ${stepNum} — ${stepTitle}: `,
        bold: true,
        color: NAVY,
        font: 'Segoe UI',
        size: 20,
      }),
      new TextRun({
        text: stepDesc,
        font: 'Segoe UI',
        size: 20,
        color: BODY_GRAY,
      }),
    ],
  });
}

function createCallout(title, text, type = 'info') {
  let borderColor = BLUE_ACCENT;
  let bg = CALLOUT_BG;
  let titleColor = NAVY;
  let textColor = BODY_GRAY;

  if (type === 'success') {
    borderColor = '10B981';
    bg = SUCCESS_BG;
    titleColor = '065F46';
    textColor = '047857';
  } else if (type === 'warning') {
    borderColor = 'D97706';
    bg = WARN_BG;
    titleColor = '92400E';
    textColor = '78350F';
  } else if (type === 'purple') {
    borderColor = '8B5CF6';
    bg = 'F5F3FF';
    titleColor = PURPLE_ACCENT;
    textColor = '4C1D95';
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
      left: { style: BorderStyle.SINGLE, size: 4, color: borderColor },
      right: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: bg, type: ShadingType.CLEAR },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 50 },
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 21,
                    color: titleColor,
                    font: 'Segoe UI',
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text,
                    size: 20,
                    color: textColor,
                    font: 'Segoe UI',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function createTable(rowsData, colWidths = []) {
  const tableRows = rowsData.map((row, rowIndex) => {
    const isHeader = rowIndex === 0;
    return new TableRow({
      children: row.map((cellText, cellIndex) => {
        const width = colWidths.length > cellIndex ? colWidths[cellIndex] : Math.floor(100 / row.length);
        return new TableCell({
          width: { size: width, type: WidthType.PERCENTAGE },
          shading: {
            fill: isHeader ? NAVY : rowIndex % 2 === 0 ? LIGHT_BG : 'FFFFFF',
            type: ShadingType.CLEAR,
          },
          margins: { top: 90, bottom: 90, left: 110, right: 110 },
          children: [
            new Paragraph({
              spacing: { before: 30, after: 30 },
              children: [
                new TextRun({
                  text: cellText,
                  bold: isHeader,
                  color: isHeader ? 'FFFFFF' : DARK_GRAY,
                  font: 'Segoe UI',
                  size: isHeader ? 20 : 19,
                }),
              ],
            }),
          ],
        });
      }),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
      left: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
      right: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
    },
    rows: tableRows,
  });
}

async function buildDoc() {
  const children = [];

  // ==========================================
  // TITLE & COVER BANNER
  // ==========================================
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 180, after: 50 },
      children: [
        new TextRun({
          text: 'RISHIKAR SPORTS — COMPLETE PLATFORM DOCUMENTATION',
          bold: true,
          size: 34,
          color: NAVY,
          font: 'Segoe UI',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 70 },
      children: [
        new TextRun({
          text: 'Core Operational Flows, Full Feature Specifications & Security Architecture',
          bold: true,
          size: 24,
          color: ORANGE,
          font: 'Segoe UI',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      children: [
        new TextRun({
          text: 'Project: Ecom-tyka | Version: 3.1 (Production Ready) | Author: Development Team | Date: November 2026',
          size: 19,
          color: MUTED_GRAY,
          font: 'Segoe UI',
          italics: true,
        }),
      ],
    })
  );

  children.push(
    createCallout(
      '📌 Executive Scope & Purpose',
      'This document provides an authoritative, end-to-end breakdown of the Rishikar Sports platform. Section 1 immediately details the exact operational mechanics of the 6 core business flows (User Registration, Product Upload, Price Update, Order Processing, GST Invoice, and Order Tracker). Subsequent sections detail the full technology stack, interactive modules, enterprise-level anti-hacking security, database architecture, and production deployment procedures.',
      'success'
    )
  );

  // =========================================================================
  // SECTION 1: CORE OPERATIONAL WORKFLOWS (HOW THE 6 CORE FEATURES WORK)
  // =========================================================================
  children.push(createH1('1. Core Operational Workflows — Step-by-Step Working'));
  children.push(
    createP(
      'Below is the precise step-by-step technical and business workflow for each of the six fundamental operations requested by management:'
    )
  );

  // 1.1 USER REGISTRATION & LOGIN
  children.push(createH2('1.1 User Registration & Authentication (ग्राहक पंजीकरण एवं लॉगिन)'));
  children.push(createCallout(
    '🔑 Flow Summary: Customer Signup ➔ bcrypt Hashing ➔ MySQL Insertion ➔ JWT Token Issue ➔ Welcome Email ➔ Session Auto-Load',
    'Ensures high-security customer account management, protected against brute-force registration bots and credential stuffing.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Customer Submission', 'Customer fills out Full Name, 10-digit Mobile Number, Email Address, and Password (minimum 6 characters) on the Account/Register modal.'));
  children.push(createStepBullet(2, 'Client-Side & Rate-Limit Gatekeeping', 'Frontend validates phone regex and email structure. Request hits authRateLimiter (Max 15 attempts per 15 minutes per IP) to block automated account creation scripts.'));
  children.push(createStepBullet(3, 'Cryptographic Password Hashing', 'Backend utilizes bcryptjs with 10 salt rounds (bcrypt.genSalt(10)) to securely hash the password. Raw passwords are never stored in plaintext.'));
  children.push(createStepBullet(4, 'Database Storage', 'User record is stored in MySQL table rs_users with a unique ID (usr_timestamp), verified against email collision.'));
  children.push(createStepBullet(5, 'JWT Token Generation', 'Backend issues a cryptographically signed JSON Web Token (JWT) using JWT_SECRET with a 30-day expiration window.'));
  children.push(createStepBullet(6, 'Transactional Welcome Email', 'Server triggers Nodemailer via SMTPS (support@rishikarsports.com:465) to dispatch a branded welcome email to the user inbox.'));
  children.push(createStepBullet(7, 'Storefront Session Hydration', 'Token and user payload are stored in browser localStorage. During checkout, customer details and addresses auto-populate with one click.'));

  // 1.2 PRODUCT UPLOAD
  children.push(createH2('1.2 Product Upload: Single & Bulk Excel (नया प्रोडक्ट अपलोड)'));
  children.push(createCallout(
    '📦 Flow Summary: Admin Entry / Excel Import ➔ Image Upload (/api/upload) ➔ SEO Slug Engine ➔ MySQL rs_products ➔ Live Storefront Sync',
    'Supports both single product cataloging and bulk catalog expansion (e.g., 70+ sports items) with zero server downtime.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Admin Authentication Check', 'Admin accesses Admin Panel via secret PIN or verified JWT with admin role. Backend validates credentials via requireAdmin middleware with timing-safe comparison.'));
  children.push(createStepBullet(2, 'Single Product Entry', 'Admin fills out Product Name, Category (jerseys, lowers, tracksuits, cricket), Selling Price, MRP, Fabric description, Stock, Sizes (S, M, L, XL, XXL), and Colors.'));
  children.push(createStepBullet(3, 'Asset Image Upload', 'Images are uploaded via POST /api/upload using Multer. Files are securely named and stored in backend/uploads/ with clean relative URLs (/uploads/filename.jpg) preventing mixed-content warnings.'));
  children.push(createStepBullet(4, 'Automated SEO Slug Generation', 'Backend creates clean, collision-resistant permalinks (e.g., rs-cricket-sublimation-jersey-dotknit) by combining title, fabric code, and auto-incrementing counters.'));
  children.push(createStepBullet(5, 'Bulk Excel Import (.xlsx)', 'For bulk inventory uploads, Admin uploads an Excel file. Backend uses xlsx (SheetJS) to validate columns and bulk-upsert records directly into MySQL.'));
  children.push(createStepBullet(6, 'Live Storefront Sync', 'Data is saved to MySQL rs_products (db.upsertProduct) and in-memory cache. Customers instantly see the new product on the live shop without server restart.'));

  // 1.3 PRICE UPDATE
  children.push(createH2('1.3 Price Update & Real-Time Sync (कीमत अपडेट एवं सर्वर सुरक्षा)'));
  children.push(createCallout(
    '💰 Flow Summary: Admin Edit ➔ MySQL UPDATE rs_products ➔ Server Pricing Engine Refresh ➔ Client Tampering Immunity',
    'Price updates instantly synchronize across the storefront, cart, and the authoritative server pricing engine.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Admin Product Selection', 'Admin navigates to Admin Panel -> Products, locates product via live search, and clicks "Edit Product".'));
  children.push(createStepBullet(2, 'Price Modification', 'Admin updates Selling Price or MRP and clicks "Save Product".'));
  children.push(createStepBullet(3, 'Authoritative Database Update', 'PUT /api/products/:slugOrId executes a parameterized query UPDATE rs_products SET price = ?, mrp = ?, data = ? WHERE id = ?.'));
  children.push(createStepBullet(4, 'Storefront Immediate Reflection', 'Active users browsing the shop, product detail pages, or collection grids see the new pricing immediately.'));
  children.push(createStepBullet(5, 'Zero-Fraud Server Authority', 'Crucially, the server pricing engine (backend/utils/pricing.js) immediately enforces the new price for any checkout attempt. If a user modifies prices via browser DevTools, the server rejects the payment or calculates the authoritative bill.'));
  children.push(createStepBullet(6, 'Customizer Fabric Rate Updates', 'Admin can also update fabric base rates (Dotknit ₹420, Lycra ₹450) or kit package add-ons (+₹320, +₹440) under Admin Settings -> instantly reflected in custom kit calculations.'));

  // 1.4 ORDER PROCESSING
  children.push(createH2('1.4 Order Processing: Checkout to Delivery (ऑर्डर प्रोसेसिंग)'));
  children.push(createCallout(
    '🛒 Flow Summary: Checkout ➔ Razorpay Signature & Cart Hash Verify ➔ MySQL Order Insertion ➔ Email Alert ➔ Courier Assignment ➔ WhatsApp Alert',
    'An automated, tamper-proof pipeline guaranteeing payment accuracy and streamlined warehouse fulfillment.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Cart Initiation', 'Customer adds items (or customized team kits with player roster) to cart, applies optional coupon (RS10, TEAM500), and provides shipping address.'));
  children.push(createStepBullet(2, 'Payment Execution (Razorpay / COD)', 'Customer pays via UPI/Card/Netbanking or selects Cash on Delivery. For online payments, Razorpay opens a secure modal.'));
  children.push(createStepBullet(3, 'Server-Side Verification & Idempotency', 'Backend POST /api/payment/verify validates the HMAC-SHA256 signature, matches the cryptographic cart_hash, checks Razorpay API for captured status, and ensures zero duplicate payments.'));
  children.push(createStepBullet(4, 'Order Creation in MySQL', 'Order is saved into rs_orders with ID RS-ORD-XXXX, timeline events ("Payment Received", "Order Placed"), payment method, and complete customer address.'));
  children.push(createStepBullet(5, 'Automated Email Confirmation', 'Nodemailer dispatches an order confirmation email containing order summary, item list, and delivery timeline to the customer email.'));
  children.push(createStepBullet(6, 'Warehouse Fulfillment & Tracking', 'Admin views the order in Admin Panel, packages the items, advances status (Placed -> Packed -> Shipped), and enters Courier Partner (e.g. Delhivery) + AWB tracking number.'));
  children.push(createStepBullet(7, 'Direct WhatsApp Update', 'Admin can click the 1-click WhatsApp button to send a pre-formatted message with order status and tracking link directly to the customer mobile.'));

  // 1.5 PRINTABLE GST INVOICE
  children.push(createH2('1.5 Printable GST Tax Invoice (जीएसटी टैक्स इनवॉइस निर्माण)'));
  children.push(createCallout(
    '📄 Flow Summary: 1-Click Trigger ➔ Dynamic HTML Builder ➔ 5% Apparel GST Math ➔ Print / Save PDF Window',
    'Generates compliant tax invoices (INV-XXXX) accessible by customers and administration anytime.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Multi-Point Access', 'Invoice button ("Download / Print Invoice") is accessible from three locations: (1) Post-order confirmation page (/order/:id), (2) Customer My Orders (/account/orders), and (3) Admin Panel Orders list & modal.'));
  children.push(createStepBullet(2, 'Dynamic Invoice Engine', 'Calls openOrderInvoice(order, settings) in frontend/src/lib/invoice.js, generating an isolated, printable document in a new browser tab.'));
  children.push(createStepBullet(3, 'Corporate Header & Compliance', 'Embeds Rishikar Sports branding, physical address (Chapra, Bihar), contact details, Invoice Number (INV-<orderNumber>), Order ID, and Paid/Pending badge.'));
  children.push(createStepBullet(4, 'Billed-To & Payment Meta', 'Displays customer name, delivery address, phone, email, Payment Mode, Razorpay Transaction ID (pay_...), and courier tracking info.'));
  children.push(createStepBullet(5, 'Itemized Specification Table', 'Lists product name, color, size, fabric, and custom squad roster details (Team Name, Player Names, Numbers, and Sleeve choices).'));
  children.push(createStepBullet(6, 'Automated 5% Apparel GST Calculation', 'Displays Items Subtotal, Coupon Discounts, Shipping, COD Fee, Grand Total, and explicit note: "Inclusive of applicable GST (Est. 5% apparel GST: ₹XX)".'));
  children.push(createStepBullet(7, 'One-Click Print / Save PDF', 'Integrated window.print() and @media print CSS automatically formats the layout for standard A4 paper, cleanly hiding navigation buttons for a crisp PDF.'));

  // 1.6 LIVE ORDER TRACKER
  children.push(createH2('1.6 Live Order Tracker (लाइव ऑर्डर ट्रैकिंग सिस्टम)'));
  children.push(createCallout(
    '🚚 Flow Summary: Universal /order/:id URL ➔ 5-Stage Visual Stepper ➔ Courier AWB Widget ➔ Activity Audit Trail ➔ Live Refresh',
    'Gives customers and support teams real-time visibility into order status, reducing support inquiries.',
    'purple'
  ));
  children.push(createStepBullet(1, 'Dedicated Order URL', 'Every order receives a permalink: /order/:id (e.g. https://rishikarsports.com/order/RS-ORD-2357).'));
  children.push(createStepBullet(2, 'Universal Accessibility', 'Accessible by logged-in customers under My Orders, or guest buyers via Order ID and mobile number verification (api.getOrder(id, phone)).'));
  children.push(createStepBullet(3, '5-Stage Visual Progress Bar', 'Interactive stepper displaying progress: Placed ➔ Packed ➔ Shipped ➔ Out for delivery ➔ Delivered with completed checkpoints.'));
  children.push(createStepBullet(4, 'Courier Partner & AWB Direct Link', 'When shipped, highlights assigned courier (Delhivery, Blue Dart, DTDC, India Post), AWB tracking code, and direct "Track Package →" link opening the tracking portal.'));
  children.push(createStepBullet(5, 'Chronological Activity Audit Trail', 'Displays an itemized event timeline ("Payment Received", "Order Placed", "Handed over to Courier") with exact dates and timestamps.'));
  children.push(createStepBullet(6, 'Real-Time Status Refresh', 'Includes a "Refresh Live Status" button allowing users to poll updated delivery states from MySQL without refreshing the browser tab.'));

  // =========================================================================
  // SECTION 2: ARCHITECTURE & TECHNOLOGY STACK
  // =========================================================================
  children.push(createH1('2. Platform Architecture & Technology Stack'));
  children.push(
    createP(
      'The platform uses a decoupled client-server architecture engineered for high speed, low memory footprint, and high security on shared cPanel hosting.'
    )
  );

  children.push(
    createTable(
      [
        ['Layer', 'Technology / Library', 'Purpose & Key Benefits'],
        ['Frontend Framework', 'React 18 + Vite', 'Component-based SPA, ultra-fast client routing, modular UI architecture.'],
        ['Styling & UI System', 'Custom CSS Tokens & Variables', 'Zero external CSS bloat, instant rendering, dark navy/orange theme, fully mobile responsive.'],
        ['Backend Runtime', 'Node.js (v20+ / v24) + Express.js', 'High-throughput asynchronous REST API deployed via cPanel Phusion Passenger.'],
        ['Primary Database', 'MySQL 8 / InnoDB (uniotechitsol_rishikar)', 'Relational persistence with foreign constraints, 100% parameterized SQL queries, connection pooling.'],
        ['Secondary Fallback', 'Local JSON Memory-Store', 'High resilience zero-downtime fallback in case of transient MySQL socket disconnects.'],
        ['Payment Gateway', 'Razorpay Live SDK + Webhooks', 'Accepts UPI, RuPay/Visa/MasterCard, Netbanking, Wallets with server-side HMAC validation.'],
        ['Mailing Engine', 'Nodemailer (SMTPS Port 465)', 'Automated order confirmation, customer signup welcome, and admin notification emails.'],
        ['Security & Protection', 'Crypto HMAC-SHA256, Sliding Window Rate Limiters', 'Anti-price tampering, anti-brute-force, timing-attack resistant comparison, SQL injection immunity.'],
        ['Web Server Config', 'Apache / LiteSpeed (.htaccess)', 'Forced HTTPS (301), Gzip/Brotli compression, directory browsing disabled, sensitive files blocked.'],
      ],
      [22, 30, 48]
    )
  );

  // =========================================================================
  // SECTION 3: COMPLETE WORKING MODULES
  // =========================================================================
  children.push(createH1('3. Complete Working Modules & Features'));

  children.push(createH2('3.1 Storefront & Product Catalog (70 Live Products)'));
  children.push(createBullet('Full catalog of 70 factory products across Cricket, Football, Running, Hoodies, Tracksuits, Polo T-shirts, and Shorts.', 'Extensive Catalog:'));
  children.push(createBullet('Instant filtering by category (T-Shirts, Lowers, Tracksuits, Cricket Kits, Sublimation Teamwear) and live search.', 'Dynamic Filter & Search:'));
  children.push(createBullet('Interactive product detail pages with size selectors (S, M, L, XL, XXL, Free Size), fabric badges, and high-resolution zoomable gallery.', 'Product Detail Page (PDP):'));
  children.push(createBullet('Smart stock status badges, minimum order quantity (MOQ) indicator, and WhatsApp Direct Enquiry integration.', 'Factory Direct Actions:'));

  children.push(createH2('3.2 Interactive 3D/Canvas Jersey Customizer Studio'));
  children.push(createP('The flagship feature allowing sports teams, clubs, colleges, and corporate leagues to build fully personalized sublimated team kits:'));
  children.push(createBullet('Dotknit Breathable (160 GSM), Superpoly Durable (180 GSM), PMC Poly Mesh (150 GSM), 4-Way Lycra (190 GSM), and Jacquard Pro Weave (210 GSM).', 'Fabric Selection:'));
  children.push(createBullet('Match Jersey Only, Jersey + Lower Set (+₹320), or Full Pro Kit with Custom Cap (+₹440).', 'Kit Packages:'));
  children.push(createBullet('Real-time 2D/3D canvas rendering of jersey patterns, collars (Round, V-Neck, Polo Collar), team name, and sponsor logos.', 'Live Visual Canvas:'));
  children.push(createBullet('Add player names, jersey numbers, sizes, and half/full sleeve preferences for up to 500 players per order.', 'Full Squad Roster Grid:'));
  children.push(createBullet('Download squad roster as Excel spreadsheet (.xlsx) for factory printing department.', 'Excel Roster Export:'));
  children.push(createBullet('Automatic tiered discounts: 15% off for 11+ kits, 22% off for 26+ kits, 30% off for 51+ kits.', 'Automated Bulk Tier Pricing:'));

  children.push(createH2('3.3 Shopping Cart, Coupons & Multi-Step Checkout'));
  children.push(createBullet('Quick slide-out cart drawer showing selected color, size, fabric, quantity, subtotal, and free shipping progress bar.', 'Slide-out Cart Drawer:'));
  children.push(createBullet('Supports RS10 (10% off), TEAM500 (₹500 flat off), WELCOME15 (15% off), and CRICKET20 (20% tournament discount).', 'Coupon Discount Engine:'));
  children.push(createBullet('Configurable via Admin panel (e.g., Free shipping above ₹999 or flat ₹79). Live sync ensures accurate calculations.', 'Shipping Calculation:'));
  children.push(createBullet('Full customer name, 10-digit mobile number, email, flat/house number, street address, city, state, and 6-digit postal PIN validation.', 'Validated Shipping Address:'));

  children.push(createH2('3.4 Admin Management Panel (Protected by Admin PIN / JWT)'));
  children.push(createBullet('Real-time overview of total revenue, orders count, pending enquiries, and low-stock alerts.', 'KPI Dashboard:'));
  children.push(createBullet('Add, edit, delete products, upload high-res images, set prices, and bulk Excel import/export.', 'Product Management:'));
  children.push(createBullet('Update order status (Packed, Shipped, Delivered), enter Courier Name, AWB Tracking number, and Expected Delivery date. One-click WhatsApp update to customer.', 'Order Processing:'));
  children.push(createBullet('Manage coupon codes, discounts, minimum order criteria, and validity.', 'Coupon Engine Admin:'));
  children.push(createBullet('Update Store Name, Contact Phone, Support Email, Physical Address, Free Shipping threshold, Flat Shipping fee, and COD charges in real-time.', 'Live Store Settings Sync:'));
  children.push(createBullet('View and manage custom team kit fabric rates (Dotknit, Lycra, etc.) and kit package add-on prices.', 'Customizer Pricing Controls:'));
  children.push(createBullet('View, call, or email customer bulk tournament enquiries.', 'Customer Enquiries CRM:'));

  // =========================================================================
  // SECTION 4: SECURITY & ANTI-HACKING ARCHITECTURE
  // =========================================================================
  children.push(createH1('4. Complete Security, Safety & Anti-Hacking Architecture'));
  children.push(
    createP(
      'To protect the business against financial fraud, price tampering, data breaches, and bot attacks, the platform employs a multi-layered defense architecture:'
    )
  );

  children.push(
    createTable(
      [
        ['Security Vector', 'Threat Mitigated', 'Implementation in Codebase'],
        ['Server-Side Pricing Engine', 'Price Tampering / Cart Modification', 'pricing.js computes payable amount authoritatively from MySQL catalog. Client amount is strictly ignored.'],
        ['Cryptographic Cart Fingerprint', 'Product Swapping during Payment', 'SHA256 HMAC hash of all cart items & rates locked in Razorpay order notes (cart_hash); re-verified on callback.'],
        ['HMAC-SHA256 Signature Check', 'Fake Payment Callbacks', 'razorpay_order_id|razorpay_payment_id verified using server secret key via crypto.createHmac.'],
        ['Timing-Safe Comparison', 'Timing Attacks on Crypto Keys', 'timingSafeHexCompare uses crypto.timingSafeEqual to prevent microsecond side-channel timing leaks.'],
        ['Server-to-Server Razorpay Fetch', 'Spoofed Client Verification', 'Backend calls Razorpay API directly to fetch payment & order, verifying INR currency and captured status.'],
        ['Zero Underpayment Tolerance', 'Partial Payment Fraud', 'Compares rzpPayment.amount in paise against pricing.total * 100. Even ₹0.01 underpayment halts order creation.'],
        ['Payment Idempotency', 'Replay Attacks & Double Orders', 'Checks rs_orders table for duplicate razorpay_payment_id or order_id before creating order records.'],
        ['Multi-Tier Rate Limiting', 'DDoS, Credential Stuffing & Flooding', 'In-memory sliding window limiters: Auth (15/15m), Payment (15/15m), Orders (20/hr), API (400/10m).'],
        ['Admin PIN Auto-Lockout', 'Admin Panel Brute Force', 'auth.js enforces 10-attempt maximum; IP is locked out for 15 minutes upon consecutive failures.'],
        ['100% Parameterized SQL', 'SQL Injection (SQLi)', 'mysql2/promise uses prepared statements (? placeholders) across all queries in db.js.'],
        ['Strict CORS Whitelist', 'Cross-Origin API Exploitation', 'Restricted to rishikarsports.com, vercel.app, and local dev environments.'],
        ['HTTP Security Headers', 'Clickjacking, MIME Sniffing, XSS', 'securityHeaders sets X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.'],
        ['Sensitive File Blocking (.htaccess)', 'Configuration & Credential Leaks', 'Apache mod_authz blocks access to .env, .git, .json, .sql, .log, .bak files with 403 Forbidden.'],
        ['Directory Browsing Disabled', 'Information Gathering / Enumeration', 'Options -Indexes in both backend and frontend .htaccess.'],
        ['Strict HTTPS Enforcement', 'Man-in-the-Middle (MitM) Attacks', 'Apache rewrite rule permanently forces all HTTP traffic to HTTPS (301 Redirect).'],
        ['Input Sanitization', 'Stored Cross-Site Scripting (XSS)', 'sanitizeString strips script tags and HTML-encodes < > before saving to database.'],
      ],
      [22, 28, 50]
    )
  );

  // =========================================================================
  // SECTION 5: DATABASE ARCHITECTURE & SCHEMA
  // =========================================================================
  children.push(createH1('5. Database Architecture & Schema Specification'));
  children.push(
    createP(
      'The platform uses an InnoDB MySQL database (uniotechitsol_rishikar) with full relational capabilities and structured JSON storage for flexible e-commerce attributes:'
    )
  );

  children.push(
    createTable(
      [
        ['Table Name', 'Primary Key', 'Key Columns', 'Description'],
        ['rs_products', 'id (INT AUTO_INCREMENT)', 'slug, name, category, price, data, updated_at', 'Stores 70 active products, variants, tags, gallery image paths, and fabric options.'],
        ['rs_orders', 'id (VARCHAR 100)', 'order_number, customer_name, customer_phone, total, status, data, created_at', 'Order records, itemized lines, custom squad roster, payment info, timeline, courier tracking.'],
        ['rs_enquiries', 'id (VARCHAR 100)', 'name, phone, status, data, created_at', 'Custom jersey teamwear quote requests and contact form submissions.'],
        ['rs_coupons', 'code (VARCHAR 50)', 'discount, type, data', 'Discount coupons, percentage/flat rates, min order criteria, and expiry.'],
        ['rs_settings', 'setting_key (VARCHAR 100)', 'setting_value (LONGTEXT)', 'Store configuration: shipping rates, free shipping threshold, COD fees, customizer fabric rates.'],
        ['rs_users', 'id (VARCHAR 100)', 'email, phone, password, data, created_at', 'Customer accounts with bcrypt hashed passwords and saved addresses.'],
        ['rs_rate_list', 'id (INT AUTO_INCREMENT)', 'data (LONGTEXT)', 'Factory wholesale price list for bulk dealers and academy quotes.'],
      ],
      [18, 20, 26, 36]
    )
  );

  // =========================================================================
  // SECTION 6: DEPLOYMENT & PRODUCTION OPERATIONS
  // =========================================================================
  children.push(createH1('6. Deployment & Production Operations Guide'));
  children.push(
    createP(
      'Step-by-step operational guide for maintaining, updating, and operating the platform on cPanel hosting:'
    )
  );

  children.push(createH2('6.1 Deployment Bundles'));
  children.push(createBullet('Contains optimized production build of React SPA. Upload and extract directly into cPanel public_html/ directory.', 'Frontend Build (cpanel-frontend-v31.zip):'));
  children.push(createBullet('Contains Express app, routes, middleware, and node_modules. Upload and extract into cPanel backend/ or sub-domain root.', 'Backend Build (cpanel-backend-v8.zip):'));

  children.push(createH2('6.2 DNS Records (GoDaddy)'));
  children.push(createBullet('Points to cPanel server IP 103.35.121.147.', 'A Record (@):'));
  children.push(createBullet('Points to backend API server.', 'A Record (api):'));
  children.push(createBullet('Priority 0 pointing to mail.rishikarsports.com (or rishikarsports.com).', 'MX Record (@):'));
  children.push(createBullet('v=spf1 +mx +a +ip4:103.35.121.147 ~all (Protects outgoing mail from Gmail spam).', 'TXT Record (SPF):'));
  children.push(createBullet('RSA public key generated by cPanel Email Deliverability.', 'TXT Record (DKIM default._domainkey):'));

  // FOOTER NOTE
  children.push(
    new Paragraph({
      spacing: { before: 300, after: 100 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: '— END OF OFFICIAL TECHNICAL DOCUMENTATION —',
          bold: true,
          size: 18,
          color: MUTED_GRAY,
          font: 'Segoe UI',
        }),
      ],
    })
  );

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Segoe UI',
            size: 20,
            color: BODY_GRAY,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1000,
              bottom: 1000,
              left: 1200,
              right: 1200,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'Rishikar Sports Complete System Documentation — Page ',
                    font: 'Segoe UI',
                    size: 18,
                    color: MUTED_GRAY,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: 'Segoe UI',
                    size: 18,
                    bold: true,
                    color: ORANGE,
                  }),
                  new TextRun({
                    text: ' of ',
                    font: 'Segoe UI',
                    size: 18,
                    color: MUTED_GRAY,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: 'Segoe UI',
                    size: 18,
                    bold: true,
                    color: ORANGE,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outPath = path.resolve('f:/Users/Gulshan Pandey/Desktop/Ecom-tyka', 'Rishikar_Sports_Full_Project_Documentation_v3.docx');
  fs.writeFileSync(outPath, buffer);
  console.log('✅ Word document updated successfully at:', outPath);
}

buildDoc().catch((err) => {
  console.error('❌ Error generating Word document:', err);
  process.exit(1);
});
