# 🌾 AgriConnect AI

**An intelligent farmer-to-market direct trading and live bidding platform.**
Farmers list crops, buyers compete with live bids like a stock market, and the farmer accepts the best offer.

## ▶️ How to open (no installation)

1. Extract the zip (right-click → **Extract All**).
2. Open the `agriconnect-ai` folder.
3. **Double-click `index.html`.** The website opens in your browser (Chrome or Edge recommended).

Everything works straight away. Data is saved in your browser, so it is still there when you reopen the file.

## 🔑 Demo accounts (one-click buttons on the Login page)

| Role | Login | Password |
|------|-------|----------|
| Farmer – Ravi Kumar | 9000000001 | Farmer@123 |
| Farmer – Lakshmi Devi | 9000000004 | Farmer@123 |
| Buyer – FreshMart Retail | 9000000002 | Buyer@123 |
| Buyer – Green Valley Wholesale | 9000000003 | Buyer@123 |
| Buyer – Kaveri Foods | 9000000005 | Buyer@123 |
| Admin (footer → Admin login) | admin@agriconnect.demo | Admin@123 |

You can also register brand-new farmer and buyer accounts. The demo OTP is shown on screen.

## 🏆 Live bidding demo for judges (use 3 browser tabs)

Each tab has its own login, so one laptop can play three people.

1. **Tab 1 – Farmer:** register (or log in as Ravi) → Dashboard → **My Products → Add product** → Tomato, quantity, quality, harvest date, prices → Publish.
2. **Tab 2 – Buyer A (FreshMart):** Wallet → add test funds → Marketplace → search "tomato" → open the listing → place a bid.
3. **Tab 3 – Buyer B (Green Valley):** open the same listing → place a **higher** bid.
4. Watch tabs 1 and 2 update **instantly**: new highest bid, "You've been outbid" notification, live activity feed.
5. **Tab 1:** compare offers → **Accept** → the listing closes, the transaction is created, payment comes from the buyer's prepaid wallet (simulated) and the farmer earns **+200 reward points**.
6. Buyers get accepted/rejected notifications and see it in **Purchase History**.
7. **AgriBot:** choose ಕನ್ನಡ / हिन्दी / English at the top → ask *"Which buyer has offered the highest price?"* or *"How many reward points do I have?"* by typing or with the 🎤 microphone. AgriBot answers from real platform data and can read the reply aloud 🔊.

## ✅ Features

- Landing page with every section, responsive on mobile, tablet and desktop
- Farmer and buyer registration with demo OTP, login/logout, profile editing, password rules, free farmer registration
- Farmer dashboard: summary cards, charts, products, live bidding, offers, accepted bids, transactions, market insights, AI recommendations, rewards, settings
- Product listing with image upload, edit, delete, close; active and closed listings
- Buyer dashboard: search and filters (crop, location, quantity, quality, price, availability), my bids, accepted bids, purchase history, wallet
- **Live competitive bidding**:
  - updates across tabs in real time;
  - shows the highest bid, number of buyers, a countdown timer and the full bid history;
  - blocks low bids, invalid quantities, bids after closing and double acceptance.
- AgriBot assistant with suggested questions, voice input, read-aloud, English/Kannada/Hindi, and an optional LLM API key
- Language selector: all 22 scheduled languages are listed; English, Kannada and Hindi are implemented, the rest are marked "coming soon"
- Reward points with configurable rules, duplicate-claim protection, history and redemption (loyalty credits, not cash)
- Equipment marketplace: search, categories, compare, details, cart, reward-point discount, demo orders, order tracking
- Market intelligence:
  - charts of prices by crop, prices by market, price history and demand;
  - selling-market recommendations;
  - a 7-day price **estimate** from linear regression.
- Simulated buyer wallet: add funds, success/failure states, receipts, refunds, low-balance alert, balance never negative
- Notifications with unread count and history
- Admin panel: users, buyer verification, listings, bidding activity, transactions/refunds, rewards, equipment, offers, wallet records, orders, complaints, analytics, reset demo data

## 🎨 3D design and real photos

- **3D hero:** a rotating 3D carousel of crop photos, an animated 3D farmland grid, and a glass live-bid card. The layers move with the mouse (parallax).
- **Tilt cards:** product, statistic, step and testimonial cards lean toward the mouse in 3D, with a light glare.
- **3D scroll animations:** sections rotate up into place as you scroll, and statistics count up.
- 3D photo collage, a 3D phone showing AgriBot, 3D number cubes, spinning reward coins, and 3D press-down buttons.
- **Real photos** of crops, farmers, markets, tractors, irrigation and seeds, from Unsplash (free license). They are listed in `js/images.js`.
  Photos need an internet connection. Offline, the site automatically shows crop illustrations instead.
  Farmers' own uploaded product photos always take priority.
- Animations switch off automatically on touch screens (no tilt) and for users who turn on "reduce motion".

## ⚠️ Honest labelling

- Wallet money is **simulated**. No real payment is ever made.
- Market prices are a **clearly labelled sample dataset**, not live Agmarknet prices. Forecasts are estimates, not guarantees.
- Equipment products, offers, statistics and testimonials are marked as **sample/demo**.
- In this version, data is stored in the browser (localStorage) and live updates work between tabs of the same browser.

## 📁 Folder structure

```
agriconnect-ai/
├── index.html            ← double-click this
├── css/style.css         ← all styling (colours at the top)
├── js/
│   ├── config.js         ← reward rules, languages, crops (easy to change)
│   ├── db.js             ← data storage + live sync between tabs
│   ├── seed.js           ← demo accounts and sample data
│   ├── auth.js           ← login, registration, OTP, roles
│   ├── services.js       ← business rules: bidding, wallet, rewards, orders
│   ├── market.js         ← sample market dataset, forecast, recommendations
│   ├── charts.js         ← charts (work offline)
│   ├── bot.js            ← AgriBot brain + voice
│   ├── i18n.js           ← English / Kannada / Hindi text
│   ├── images.js         ← real photo list (swap in your own)
│   ├── fx.js             ← 3D tilt, reveal and count-up effects
│   ├── ui.js, app.js     ← helpers and page router
│   └── pages/            ← one file per screen
└── fullstack-starter/    ← optional React + FastAPI + MySQL version (needs setup)
```

To reset everything back to the original demo data: log in as Admin → Analytics → **Reset demo data**.
