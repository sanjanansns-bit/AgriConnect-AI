/* Landing page (home) and privacy page */
Pages.landing = {
  // Live price ticker from the (sample) market dataset
  tickerItems() {
    return CROPS.map((c) => {
      const avg = Market.averageSeries(c.name, {}, 10);
      if (!avg.length) return "";
      const ch = Market.changePct(avg, 7);
      return `<span class="tick"><b>${c.emoji} ${c.name}</b> ₹${avg[avg.length - 1].modal.toLocaleString("en-IN")}/q <i class="${ch >= 0 ? "up" : "down"}">${ch >= 0 ? "▲" : "▼"} ${Math.abs(ch)}%</i></span>`;
    }).join("");
  },

  render() {
    const products = DB.where("products", (p) => Svc.isOpen(p)).sort((a, b) => Svc.liveBids(b.id).length - Svc.liveBids(a.id).length).slice(0, 4);
    const users = DB.all("users");
    const stats = {
      farmers: users.filter((u) => u.role === "farmer").length,
      buyers: users.filter((u) => u.role === "buyer" && u.is_active).length,
      products: DB.all("products").length,
      txns: DB.where("transactions", (t) => t.status === "completed").length,
    };
    const feat = products[0];
    const featBids = feat ? Svc.liveBids(feat.id).slice(0, 3) : [];
    const equipment = DB.where("equipment", (e) => e.is_active).sort((a, b) => b.max_points - a.max_points).slice(0, 3);
    const ring = CROPS.map((c, i) => `<div class="ring-card" style="--i:${i}">${Img.tag(c.name, { w: 360, cls: "ring-img", emoji: c.emoji, bg: c.color, eager: true })}<span>${c.emoji} ${c.name}</span></div>`).join("");
    const ticker = this.tickerItems();

    return `
    <section class="hero3d" style="${Img.bg("farmerOxen")}">
      <div class="field-plane" aria-hidden="true"></div>
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="container hero3d-grid">
        <div class="hero-copy">
          <span class="eyebrow eyebrow-light">${t("hero_eyebrow")}</span>
          <h1>${t("hero_title")}</h1>
          <p class="lead">${t("hero_desc")}</p>
          <div class="hero-actions">
            <a href="#/register?role=farmer" class="btn btn-gold btn-lg btn-3d">${t("join_farmer")}</a>
            <a href="#/register?role=buyer" class="btn btn-light btn-lg btn-3d">${t("join_buyer")}</a>
            <a href="#/marketplace" class="btn btn-glass btn-lg">${t("explore")} →</a>
          </div>
          <div class="trust trust-light"><span>✓ ${t("free_reg")}</span><span>✓ ${t("no_sub")}</span><span>✓ ${t("transparent")}</span></div>
        </div>

        <div class="scene3d" aria-label="Crops traded on AgriConnect AI">
          <div class="ring">${ring}</div>
          ${feat ? `<a class="glass-bid" href="#/product/${feat.id}" data-tilt="10">
            <div class="row-between"><b>${UI.crop(feat.crop_name).emoji} ${UI.esc(feat.crop_name)} · ${UI.num(feat.quantity)} ${feat.unit}</b><span class="badge badge-live"><span class="live-dot"></span>LIVE</span></div>
            <div class="glass-price">${featBids[0] ? UI.money(featBids[0].amount) : UI.money(feat.min_price)}<small>/${feat.unit}</small></div>
            <div class="small">${featBids[0] ? "Highest bid · " + UI.esc(Svc.userName(featBids[0].buyer_id)) : "Minimum price · no bids yet"}</div>
            <div class="glass-row"><span>👥 ${Svc.liveBids(feat.id).length} buyers</span><span>⏱ <b data-countdown="${feat.auction_end_at}">${UI.countdown(feat.auction_end_at)}</b></span></div>
          </a>` : ""}
        </div>
      </div>
      ${ticker ? `<div class="ticker-band" aria-label="Sample market prices"><div class="ticker-track">${ticker}${ticker}</div><span class="ticker-label">Sample prices</span></div>` : ""}
    </section>

    <section class="section" id="how">
      <div class="container">
        <div class="section-head reveal"><span class="eyebrow">How it works</span><h2>From farm to the best offer in six steps</h2><p>Simple enough for first-time users. Every step is recorded on the platform.</p></div>
        <div class="steps3d">
          ${[["👨‍🌾", "Farmer registers", "Free sign-up with mobile number and demo OTP verification."], ["📸", "Lists the crop", "Quantity, quality, harvest date, expected and minimum price, photo."], ["🔍", "Buyers discover it", "Retailers, wholesalers, companies and consumers search and filter."], ["⚡", "Buyers compete", "Live bids update instantly across screens, like a stock ticker."], ["🤝", "Farmer accepts the best", "Compare every offer side by side and accept one."], ["🧾", "Transaction recorded", "Transparent record, buyer purchase history and farmer reward points."]]
            .map(([ic, h, p], i) => `<div class="step3d tilt-card reveal" style="--d:${i * 70}ms"><div class="step-cube"><span>${i + 1}</span></div><div class="step-ico">${ic}</div><h3>${h}</h3><p class="mb0 muted">${p}</p></div>`).join("")}
        </div>
      </div>
    </section>

    <section class="stats-band" style="${Img.bg("tractor", 1600, "linear-gradient(rgba(10,36,22,.88), rgba(10,36,22,.88))")}">
      <div class="container">
        <div class="row-between" style="margin-bottom:22px"><h2 class="mb0" style="color:#fff">Platform statistics</h2>${UI.sample("Demo data stored in this browser")}</div>
        <div class="grid g4">
          ${[["👨‍🌾", stats.farmers, "Registered farmers"], ["🏪", stats.buyers, "Active buyers"], ["🌾", stats.products, "Products listed"], ["✅", stats.txns, "Successful transactions"]]
            .map(([ic, n, l]) => `<div class="stat3d tilt-card reveal"><div class="stat3d-ico">${ic}</div><b data-count="${n}">0</b><span>${l}</span></div>`).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="row-between section-head reveal" style="max-width:none"><div><span class="eyebrow">Marketplace</span><h2 class="mb0">Featured agricultural products</h2></div><a href="#/marketplace" class="btn btn-outline">View all</a></div>
        <div class="grid g4">${products.map((p) => Pages.marketplace.card(p)).join("") || UI.empty("🌱", "No active listings yet.")}</div>
      </div>
    </section>

    <section class="section section-alt" id="why">
      <div class="container why-grid">
        <div class="collage3d reveal" aria-hidden="true">
          <div class="layer l1">${Img.tag("riceHarvest", { w: 700, cls: "collage-img", emoji: "🌾" })}</div>
          <div class="layer l2">${Img.tag("market", { w: 600, cls: "collage-img", emoji: "🧺" })}</div>
          <div class="layer l3">${Img.tag("seedlingHand", { w: 500, cls: "collage-img", emoji: "🌱" })}</div>
          <div class="collage-badge">🌾 Direct <small>farm-to-buyer trading</small></div>
        </div>
        <div>
          <div class="section-head reveal"><span class="eyebrow">About · Why AgriConnect AI?</span><h2>Built to put more money in farmers' hands</h2><p>Too many intermediaries take a share of every sale. AgriConnect AI lets farmers sell directly and lets the market decide a fair price through open bidding.</p></div>
          <div class="grid g2">
            ${[["🤝", "No middlemen", "Sell directly and keep a larger share."], ["📈", "Competitive bidding", "Buyers compete in real time."], ["🧠", "AI market insights", "Trends and estimates, never guarantees."], ["🗣️", "Your language, your voice", "English, ಕನ್ನಡ, हिन्दी with voice."], ["🎁", "Farmer rewards", "Points redeemable for equipment."], ["🔒", "Free and transparent", "No fee for farmers. Every bid recorded."]]
              .map(([i, h, p]) => `<div class="feature3d tilt-card reveal"><div class="feature-icon">${i}</div><div><h3>${h}</h3><p class="mb0 muted small">${p}</p></div></div>`).join("")}
          </div>
          
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container grid g2" style="align-items:center;gap:56px">
        <div class="reveal">
          <span class="eyebrow">AI assistant</span>
          <h2>Meet AgriBot – Your Smart Farming Market Assistant</h2>
          <p class="muted">Ask about your highest bid, your reward points, market prices or where to sell, by typing or speaking in English, Kannada or Hindi. AgriBot answers from your real listings and bids, and reads replies aloud.</p>
          <div class="row"><a href="#/assistant" class="btn btn-primary btn-3d">Talk to AgriBot</a><span class="chip">🎤 Voice</span><span class="chip">🔊 Read aloud</span><span class="chip">ಕನ್ನಡ · हिन्दी · English</span></div>
        </div>
        <div class="phone-stage reveal">
          <div class="phone3d" data-tilt="12">
            <div class="phone-notch"></div>
            <div class="phone-screen">
              <div class="phone-head">🤖 AgriBot ${UI.sample("Example")}</div>
              <div class="msg user">Which buyer has offered the highest price?</div>
              <div class="msg bot">FreshMart Retail: ₹22.75/kg for 300 kg — ₹2.75 above your minimum price.</div>
              <div class="msg user">ಈರುಳ್ಳಿ ಮಾರಾಟಕ್ಕೆ ಯಾವ ಮಾರುಕಟ್ಟೆ ಸೂಕ್ತ?</div>
              <div class="msg bot">ಮಾದರಿ ಡೇಟಾ ಪ್ರಕಾರ ಯಶವಂತಪುರ APMC ಉತ್ತಮ. ಇದು ಅಂದಾಜು ಮಾತ್ರ.</div>
              <div class="phone-input"><span>Type or speak…</span><b>🎤</b></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="rewards-band rewards3d reveal" style="${Img.bg("planting", 1400, "linear-gradient(110deg, rgba(10,36,22,.95), rgba(18,50,31,.8))")}">
          <span class="eyebrow" style="color:var(--gold-500)">Farmer rewards</span>
          <h2>Earn points every time you grow with us</h2>
          <p>Reward points are loyalty credits for the platform. They are not cash, loans or withdrawable credit.</p>
          <div class="grid g4" style="margin-top:20px">
            ${["registration", "profile_complete", "product_listed", "transaction_completed"].map((k) => `<div class="card coin-card tilt-card"><div class="coin">🪙</div><b>+${REWARD_RULES[k].points}</b>${REWARD_RULES[k].label}</div>`).join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="row-between section-head reveal" style="max-width:none"><div><span class="eyebrow">Equipment marketplace</span><h2 class="mb0">Agricultural equipment offers</h2></div><a href="#/equipment" class="btn btn-outline">Shop equipment</a></div>
        <div class="grid g3">${equipment.map((e) => `<a href="#/equipment" class="card product-card photo-card">
          <div class="photo-wrap">${Img.tag(EQUIP_PHOTOS[e.category], { w: 600, cls: "thumb thumb-md", emoji: e.icon })}<span class="photo-icon">${e.icon}</span></div>
          <h3>${UI.esc(e.name)}</h3><p class="muted small mb0">${UI.esc(e.brand)}</p>
          <div class="row"><span class="muted" style="text-decoration:line-through">${UI.money(e.original_price)}</span><span class="price-big">${UI.money(e.discounted_price)}</span></div>
          <div class="row"><span class="badge badge-ok">Use up to ${e.max_points} points</span>${e.is_sample ? UI.sample("Sample offer") : ""}</div></a>`).join("")}</div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="row-between section-head reveal" style="max-width:none"><div><span class="eyebrow">Testimonials</span><h2 class="mb0">What users could say</h2></div>${UI.sample("Sample testimonials, not real users")}</div>
        <div class="grid g3">
          ${[["Four buyers bid on my tomatoes and I sold above my expected price.", "Sample farmer · Kolar", "👨‍🌾"], ["We buy fresh produce directly from farmers and can see the full bid history.", "Sample retailer · Bengaluru", "🏪"], ["Asking AgriBot in Kannada by voice made it very easy for me.", "Sample farmer · Mandya", "👩‍🌾"]]
            .map(([q, w, a]) => `<div class="card quote-card tilt-card reveal"><div class="quote-mark">“</div><p class="quote">${q}</p><div class="row"><span class="avatar-lg">${a}</span><p class="small muted mb0">${w}</p></div></div>`).join("")}
        </div>
      </div>
    </section>

    <section class="cta3d" style="${Img.bg("sugarHarvest", 1600, "linear-gradient(90deg, rgba(10,36,22,.94), rgba(10,36,22,.6))")}">
      <div class="container row-between">
        <div><h2 style="color:#fff">Ready to get a better price for your harvest?</h2><p style="color:#dfe9e2" class="mb0">Registration is free for farmers. Buyers can start bidding in minutes.</p></div>
        <div class="row"><a href="#/register?role=farmer" class="btn btn-gold btn-lg btn-3d">${t("join_farmer")}</a><a href="#/register?role=buyer" class="btn btn-light btn-lg btn-3d">${t("join_buyer")}</a></div>
      </div>
    </section>
    <p class="container small muted" style="margin-top:14px">Photos: Unsplash (free license). Photos need internet; illustrations are shown when offline.</p>`;
  },
};

Pages.privacy = {
  render: () => `<div class="container section" style="max-width:800px">
    <h1>Privacy & terms</h1>
    <div class="card stack">
      <p>This is a hackathon prototype. In this browser version, all data (accounts, listings, bids, wallet records) is stored only in <b>your own browser</b> (localStorage) and is never sent to a server.</p>
      <p>The buyer wallet uses <b>simulated money</b>. No real payments are made and no bank or card details are collected.</p>
      <p>Reward points are platform loyalty credits. They are not cash, loans or withdrawable credit.</p>
      <p>Market prices shown are <b>sample data</b> for demonstration and price predictions are estimates, not guarantees.</p>
      <p class="mb0">If you enter an LLM API key on the AgriBot page, it is kept only for the current browser tab and is sent only to the LLM provider together with your question.</p>
    </div></div>`,
};
