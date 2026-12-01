/* =========================================================
   market.js — market price intelligence.
   ⚠ SAMPLE DATASET: prices are generated from realistic base values
   with seasonal patterns. They are NOT live Agmarknet/eNAM prices.
   The full-stack version can load real CSVs from data.gov.in/Agmarknet.
   Forecasts use linear regression = an ESTIMATE, never a guarantee.
   ========================================================= */
const MARKETS = [
  { market: "Kolar APMC",         district: "Kolar",       state: "Karnataka",      crops: ["Tomato", "Potato", "Onion", "Maize"], size: 1.2 },
  { market: "Yeshwanthpur APMC",  district: "Bengaluru",   state: "Karnataka",      crops: ["Tomato", "Onion", "Potato", "Rice", "Maize"], size: 1.6 },
  { market: "Hubballi APMC",      district: "Dharwad",     state: "Karnataka",      crops: ["Onion", "Maize", "Cotton", "Wheat"], size: 1.1 },
  { market: "Mandya APMC",        district: "Mandya",      state: "Karnataka",      crops: ["Rice", "Sugarcane", "Tomato"], size: 0.9 },
  { market: "Davanagere APMC",    district: "Davanagere",  state: "Karnataka",      crops: ["Maize", "Rice", "Cotton", "Onion"], size: 1.0 },
  { market: "Lasalgaon APMC",     district: "Nashik",      state: "Maharashtra",    crops: ["Onion", "Tomato", "Wheat"], size: 2.0 },
  { market: "Pune Market Yard",   district: "Pune",        state: "Maharashtra",    crops: ["Onion", "Tomato", "Potato", "Wheat", "Sugarcane"], size: 1.5 },
  { market: "Agra Mandi",         district: "Agra",        state: "Uttar Pradesh",  crops: ["Potato", "Wheat", "Onion"], size: 1.4 },
  { market: "Khanna Mandi",       district: "Ludhiana",    state: "Punjab",         crops: ["Wheat", "Rice", "Maize", "Cotton"], size: 1.8 },
  { market: "Indore Mandi",       district: "Indore",      state: "Madhya Pradesh", crops: ["Wheat", "Onion", "Potato", "Maize", "Cotton"], size: 1.5 },
  { market: "Rajkot APMC",        district: "Rajkot",      state: "Gujarat",        crops: ["Cotton", "Wheat", "Onion"], size: 1.3 },
  { market: "Bowenpally Market",  district: "Hyderabad",   state: "Telangana",      crops: ["Tomato", "Onion", "Rice", "Cotton"], size: 1.2 },
];
// Base modal price in Rs per QUINTAL, volatility, typical daily arrivals (tonnes)
const CROP_BASE = {
  Rice: { price: 3100, vol: 0.03, arrivals: 120 }, Wheat: { price: 2550, vol: 0.025, arrivals: 200 },
  Tomato: { price: 1700, vol: 0.12, arrivals: 90 }, Onion: { price: 2200, vol: 0.09, arrivals: 150 },
  Cotton: { price: 7200, vol: 0.03, arrivals: 60 }, Sugarcane: { price: 340, vol: 0.015, arrivals: 400 },
  Potato: { price: 1450, vol: 0.06, arrivals: 140 }, Maize: { price: 2150, vol: 0.035, arrivals: 110 },
};
const HISTORY_DAYS = 120;

const Market = {
  _cache: {},

  _rng(seedStr) { // deterministic random numbers so charts stay the same every time
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  },

  // Daily series for one crop in one market (last HISTORY_DAYS days, ending today)
  series(crop, marketName) {
    const key = crop + "|" + marketName + "|" + new Date().toISOString().slice(0, 10);
    if (this._cache[key]) return this._cache[key];
    const m = MARKETS.find((x) => x.market === marketName);
    const base = CROP_BASE[crop];
    if (!m || !base || !m.crops.includes(crop)) return [];
    const rnd = this._rng(crop + marketName);
    const offset = (rnd() - 0.5) * 0.16;          // market-specific price level ±8%
    const trend = (rnd() - 0.45) * 0.0025;        // slow drift per day
    const phase = rnd() * Math.PI * 2;
    let walk = 0;
    const out = [];
    for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const dayIdx = HISTORY_DAYS - 1 - i;
      walk = walk * 0.92 + (rnd() - 0.5) * base.vol;
      const seasonal = Math.sin(dayIdx / 18 + phase) * base.vol * 0.9;
      const modal = Math.round(base.price * (1 + offset + trend * dayIdx + seasonal + walk));
      const spread = Math.round(modal * (0.06 + rnd() * 0.05));
      const arrivals = Math.max(5, Math.round(base.arrivals * m.size * (1 - seasonal * 2 + (rnd() - 0.5) * 0.35)));
      out.push({ date, crop, market: m.market, district: m.district, state: m.state, min: modal - spread, max: modal + spread, modal, arrivals, source: "SAMPLE" });
    }
    this._cache[key] = out;
    return out;
  },

  marketsFor({ crop, state, district, market } = {}) {
    return MARKETS.filter((m) => (!crop || m.crops.includes(crop)) && (!state || m.state === state) && (!district || m.district === district) && (!market || m.market === market));
  },
  states() { return [...new Set(MARKETS.map((m) => m.state))].sort(); },
  districts(state) { return [...new Set(MARKETS.filter((m) => !state || m.state === state).map((m) => m.district))].sort(); },

  latest(crop, marketName) { const s = this.series(crop, marketName); return s[s.length - 1]; },

  // Average latest modal price of a crop across markets (optionally filtered)
  avgLatest(crop, filter = {}) {
    const ms = this.marketsFor({ ...filter, crop });
    if (!ms.length) return null;
    return Math.round(ms.reduce((s, m) => s + this.latest(crop, m.market).modal, 0) / ms.length);
  },

  // Average price per day across chosen markets
  averageSeries(crop, filter = {}, days = 90) {
    const ms = this.marketsFor({ ...filter, crop });
    if (!ms.length) return [];
    const all = ms.map((m) => this.series(crop, m.market).slice(-days));
    return all[0].map((row, i) => ({ date: row.date, modal: Math.round(all.reduce((s, ser) => s + ser[i].modal, 0) / all.length), arrivals: all.reduce((s, ser) => s + ser[i].arrivals, 0) }));
  },

  changePct(series, days = 7) {
    if (series.length <= days) return 0;
    const a = series[series.length - 1 - days].modal, b = series[series.length - 1].modal;
    return Math.round(((b - a) / a) * 1000) / 10;
  },

  // Simple linear regression forecast (the full-stack version uses scikit-learn LinearRegression)
  forecast(series, daysAhead = 7, window = 30) {
    const data = series.slice(-window);
    const n = data.length;
    if (n < 5) return null;
    const xs = data.map((_, i) => i), ys = data.map((d) => d.modal);
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
    const slope = num / den, intercept = my - slope * mx;
    const resid = Math.sqrt(ys.reduce((s, y, i) => s + (y - (intercept + slope * xs[i])) ** 2, 0) / (n - 2));
    const points = [];
    for (let k = 1; k <= daysAhead; k++) {
      const x = n - 1 + k;
      const y = Math.round(intercept + slope * x);
      const band = Math.round(1.96 * resid * Math.sqrt(1 + 1 / n + (x - mx) ** 2 / den));
      points.push({ date: new Date(Date.now() + k * 86400000).toISOString().slice(0, 10), modal: y, low: y - band, high: y + band });
    }
    return { points, slopePerDay: Math.round(slope * 10) / 10, model: "Linear regression on last " + n + " days" };
  },

  // Demand signal: recent arrivals vs. 60-day average (fewer arrivals => higher demand pressure)
  demand(crop, marketName) {
    const s = this.series(crop, marketName);
    const recent = s.slice(-7).reduce((a, r) => a + r.arrivals, 0) / 7;
    const avg = s.slice(-60).reduce((a, r) => a + r.arrivals, 0) / 60;
    const ratio = avg / recent;
    return { ratio, level: ratio > 1.08 ? "High" : ratio < 0.93 ? "Low" : "Moderate" };
  },

  // Rank markets for a farmer. Transport costs are rough ASSUMPTIONS for illustration.
  recommend({ crop, quantityQuintal = 10, state = "", district = "" }) {
    const ms = this.marketsFor({ crop });
    const rows = ms.map((m) => {
      const s = this.series(crop, m.market);
      const last = s[s.length - 1];
      const dist = m.district === district ? 0 : m.state === state ? 1 : 2;
      const transport = [25, 90, 260][dist]; // Rs per quintal (assumed)
      const dem = this.demand(crop, m.market);
      const change = this.changePct(s, 7);
      const bulkBonus = quantityQuintal > 100 && m.size >= 1.5 ? 20 : 0;
      const net = last.modal - transport;
      const score = net + change * 8 + (dem.ratio - 1) * 400 + bulkBonus;
      const reasons = [];
      reasons.push(`Latest modal price ${UI.money(last.modal)}/q`);
      reasons.push(dist === 0 ? "In your district (low transport cost)" : dist === 1 ? "Same state (moderate transport)" : "Other state (high transport)");
      reasons.push(`${dem.level} demand · 7-day trend ${change > 0 ? "+" : ""}${change}%`);
      if (bulkBonus) reasons.push("Large market suits your big quantity");
      return { ...m, modal: last.modal, transport, net, change, demand: dem.level, score, reasons, estIncome: Math.round(net * quantityQuintal) };
    });
    return rows.sort((a, b) => b.score - a.score);
  },

  toQuintal(qty, unit) { return unit === "kg" ? qty / 100 : unit === "tonne" ? qty * 10 : qty; },
  perUnitFromQuintal(priceQ, unit) { return unit === "kg" ? priceQ / 100 : unit === "tonne" ? priceQ * 10 : priceQ; },
};
