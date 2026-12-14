# Flexo Kart — Wholesale, Return Gifts & Customized Products

Next.js (frontend + backend ek hi project) + MongoDB Atlas + Razorpay. Vercel par direct deploy.
**Is version me GST / GSTIN ka koi feature nahi hai** (bina GST number ke chalane ke liye).

## Setup
```bash
npm install
cp .env.example .env.local     # MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
node scripts/seed.js           # default settings + policies
npm run dev                    # http://localhost:3000   |  admin: /admin/login
```
Vercel: GitHub par push -> Import -> env variables daalo -> Deploy.

## Naya design
Naya "Flexo" look: Sora + DM Sans fonts, glass header, category pills, mobile bottom tab bar, rounded cards,
gradient hero, promo tiles, animated footer. 6 colour themes (Aurora, Midnight, Ocean, Royal, Sunset, Emerald) — admin default set karta hai.

## Customization (return gifts, printed bags...)
Admin > Products > Add/Edit > **Customization Options**:
- ON karo, phir Quick add: Name/Text, Logo/Photo upload, Colour, Printing type, Packaging, Add-ons, Instructions, Date
- Har field: required ya optional, max characters, extra charge (per unit ya one-time), options ke apne daam + swatch colour
- Customer product page par chunta hai -> cart me alag line banti hai (alag naam = alag line)
- Price server par dobara calculate hota hai (browser ka price trust nahi hota)
- Customer ki uploaded photo/PDF (max 3 MB) order me save hoti hai; Admin > Orders me "Customization details" me download link
- Switch: Admin > Features & Controls > Product customization

## Unit: kg ya pcs
Product add/edit > B2B / Wholesale Settings > **"Ye product kis unit me bikta hai?"**: pcs, kg, g, litre, ml, box, packet, dozen, pair, set, meter, carton, bag ya apna unit.
- kg/litre me 0.5 step ke saath 2.5 kg jaisi quantity chalti hai; pcs me poore number
- MOQ, bulk price tiers, cart, checkout, invoice sab me unit dikhta hai

## Baaki features (pichle versions se)
B2B bulk tiers + MOQ, quote requests (+WhatsApp), staff roles, buyer approval, activity log, inventory/low stock,
sales reports, hero slider styles, live visitors, storage manager, import/export, abandoned checkout fix, policies.

## Dhyan do
- Policies template hain — live se pehle CA/lawyer se check karwa lo.
- Customer uploads database me store hote hain (Storage Manager me dikhte hain). "Unused files delete" order se jude files ko delete nahi karta.
- Test orders pehle Razorpay test mode me karo.
