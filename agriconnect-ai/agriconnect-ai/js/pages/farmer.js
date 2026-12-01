/* Farmer dashboard: summary, products (add/edit/delete), live bids, offers,
   transactions, market insights, AI recommendations, rewards, profile */
function dashLayout(user, base, tabs, active, content) {
  return `<div class="container"><div class="dash">
    <nav class="side" aria-label="Dashboard">
      <div class="side-head"><b>${UI.esc(user.full_name)}</b><span class="small muted">${user.role === "farmer" ? `${UI.esc(user.district)}, ${UI.esc(user.state)}` : user.role === "buyer" ? UI.esc(BUYER_CATEGORIES[user.buyer_category] || "") : "Administrator"}</span></div>
      ${tabs.map(([id, ico, label]) => `<a href="${id.startsWith("#") ? id : `${base}/${id}`}" class="${active === id ? "active" : ""}"><span class="ico">${ico}</span>${label}</a>`).join("")}
    </nav>
    <section>${content}</section>
  </div></div>`;
}

Pages.farmer = {
  roles: ["farmer"],
  tabs() {
    const u = Auth.current();
    const unread = u ? Svc.unread(u.id) : 0;
    return [["overview", "🏠", t("t_overview")], ["products", "🌾", t("t_products")], ["live", "📈", t("t_live")], ["offers", "💰", t("t_offers")], ["accepted", "✅", t("t_accepted")],
      ["history", "🧾", t("t_history")], ["insights", "📊", t("t_insights")], ["ai", "🤖", t("t_ai")], ["#/notifications", "🔔", `${t("notifications")}${unread ? ` (${unread})` : ""}`], ["rewards", "🎁", t("t_rewards")], ["settings", "⚙️", t("t_settings")]];
  },
  data(u) {
    const mine = DB.where("products", (p) => p.farmer_id === u.id);
    const ids = new Set(mine.map((p) => p.id));
    const bids = DB.where("bids", (b) => ids.has(b.product_id));
    const activeBids = bids.filter((b) => b.status === "active" && DB.get("products", b.product_id).status === "active");
    const txns = DB.where("transactions", (t) => t.farmer_id === u.id);
    return { mine, bids, activeBids, txns, points: Svc.points(u.id) };
  },

  render(ctx) {
    const u = ctx.user, tab = ctx.params.tab || "overview";
    const views = { overview: this.overview, products: this.products, live: this.liveTab, offers: this.offers, accepted: this.accepted, history: this.history, insights: this.insights, ai: this.ai, rewards: () => Pages.rewards.content(u), settings: () => `<div class="page-title"><h2>${t("t_settings")}</h2></div>${Pages.profile.form(u)}` };
    const view = views[tab] || views.overview;
    return dashLayout(u, "#/farmer", this.tabs(), tab, view.call(this, u, ctx));
  },

  overview(u) {
    const d = this.data(u);
    const highest = d.activeBids.reduce((m, b) => (b.amount * 1 > (m?.amount || 0) ? b : m), null);
    const completed = d.txns.filter((t) => t.status === "completed");
    const byCrop = {};
    completed.forEach((t) => { byCrop[t.crop_name] = (byCrop[t.crop_name] || 0) + t.total_amount; });
    const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
    const ids = new Set(d.mine.map((p) => p.id));
    const hist = DB.where("bid_history", (h) => ids.has(h.product_id) && ["placed", "increased"].includes(h.action));
    const perDay = days.map((day) => hist.filter((h) => h.created_at.slice(0, 10) === day).length);
    const notes = DB.where("notifications", (n) => n.user_id === u.id).slice(-5).reverse();
    return `<div class="page-title"><div><span class="eyebrow">Farmer dashboard</span><h1 style="font-size:1.9rem">Namaste, ${UI.esc(u.full_name.split(" ")[0])} 🙏</h1></div><a href="#/farmer/products?add=1" class="btn btn-primary">＋ ${t("add_product")}</a></div>
      <div class="stats">
        ${UI.statCard("🌾", d.mine.length, t("d_products"), `${d.mine.filter((p) => p.status === "active").length} active`)}
        ${UI.statCard("📈", d.activeBids.length, t("d_active_bids"))}
        ${UI.statCard("💰", highest ? UI.money(highest.amount) : "—", t("d_highest"), highest ? UI.esc(DB.get("products", highest.product_id).crop_name) + " /" + DB.get("products", highest.product_id).unit : "")}
        ${UI.statCard("🧾", completed.length, t("d_completed"), completed.length ? UI.money(completed.reduce((s, t) => s + t.total_amount, 0)) + " earned" : "")}
        ${UI.statCard("🎁", d.points.balance, t("d_points"), "Loyalty credits")}
      </div>
      <div class="grid g2">
        <div class="card"><h3>Crop sales (₹)</h3>${Charts.bar(Object.entries(byCrop).map(([label, value]) => ({ label, value })), { valuePrefix: "₹" })}</div>
        <div class="card"><h3>Bidding activity (last 14 days)</h3>${Charts.line([{ name: "Bids received", values: perDay }], days.map(Charts.shortDate))}</div>
      </div>
      <div class="grid g2 mt">
        <div class="card"><div class="row-between"><h3>Active listings</h3><a href="#/farmer/live" class="small">View all</a></div>
          ${d.mine.filter((p) => p.status === "active").slice(0, 4).map((p) => { const top = Svc.highest(p.id); return `<a class="list-item" href="#/product/${p.id}" style="text-decoration:none;color:inherit">${UI.thumb(p, "sm")}<div class="grow"><div class="title">${UI.esc(p.crop_name)} · ${UI.num(p.quantity)} ${p.unit}</div><div class="small muted">${Svc.liveBids(p.id).length} bids · ${Svc.isOpen(p) ? `⏱ <span data-countdown="${p.auction_end_at}">${UI.countdown(p.auction_end_at)}</span>` : "Bidding ended"}</div></div><b>${top ? UI.money(top.amount) : "—"}</b></a>`; }).join("") || UI.empty("🌱", "No active listings.", `<a class="btn btn-primary btn-sm" href="#/farmer/products?add=1">${t("add_product")}</a>`)}
        </div>
        <div class="card"><div class="row-between"><h3>${t("notifications")}</h3><a href="#/notifications" class="small">View all</a></div>
          ${notes.map((n) => `<a class="list-item" href="${n.link || "#/notifications"}" style="text-decoration:none;color:inherit"><div class="grow"><div class="title">${n.is_read ? "" : "🔵 "}${UI.esc(n.title)}</div><div class="small muted">${UI.esc(n.message)}</div></div><span class="small muted nowrap">${UI.ago(n.created_at)}</span></a>`).join("") || UI.empty("🔔", "No notifications yet.")}
        </div>
      </div>`;
  },

  products(u, ctx) {
    const filter = ctx.query.show || "all";
    let rows = DB.where("products", (p) => p.farmer_id === u.id).slice().reverse();
    if (filter === "active") rows = rows.filter((p) => p.status === "active");
    if (filter === "closed") rows = rows.filter((p) => p.status !== "active");
    return `<div class="page-title"><h2>${t("t_products")}</h2><button class="btn btn-primary" id="add-product">＋ ${t("add_product")}</button></div>
      <div class="tabs">${[["all", "All"], ["active", "Active listings"], ["closed", "Closed / sold"]].map(([k, l]) => `<a class="tab ${filter === k ? "active" : ""}" href="#/farmer/products?show=${k}">${l}</a>`).join("")}</div>
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th></th><th>Crop</th><th>Quantity</th><th>Expected / Min</th><th>Highest bid</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${rows.map((p) => { const top = Svc.highest(p.id); return `<tr>
        <td>${UI.thumb(p, "sm")}</td>
        <td><b>${UI.esc(p.crop_name)}</b><div class="small muted">${QUALITIES[p.quality].split(" ")[0]} · harvested ${UI.date(p.harvest_date)}</div></td>
        <td class="nowrap">${UI.num(p.quantity)} ${p.unit}</td>
        <td class="nowrap">${UI.money(p.expected_price)} / ${UI.money(p.min_price)}<div class="small muted">per ${p.unit}</div></td>
        <td class="nowrap">${top ? `<b>${UI.money(top.amount)}</b><div class="small muted">${Svc.liveBids(p.id).length} bids</div>` : "—"}</td>
        <td>${Svc.isOpen(p) ? UI.badge("active") : UI.badge(p.status === "active" ? "ended" : p.status)}</td>
        <td><div class="actions"><a class="btn btn-outline btn-sm" href="#/product/${p.id}">View</a>${p.status === "active" ? `<button class="btn btn-ghost btn-sm" data-edit="${p.id}">Edit</button><button class="btn btn-ghost btn-sm" data-close="${p.id}">Close</button>` : ""}${!DB.all("bids").some((b) => b.product_id === p.id) ? `<button class="btn btn-danger btn-sm" data-del="${p.id}">Delete</button>` : ""}</div></td>
      </tr>`; }).join("") || `<tr><td colspan="7">${UI.empty("🌱", "No products here yet.")}</td></tr>`}
      </tbody></table></div></div>`;
  },

  productForm(p, u) {
    const v = p || { crop_name: "Tomato", category: "vegetables", unit: "kg", quality: "standard", harvest_date: new Date().toISOString().slice(0, 10), village: u.village, district: u.district, state: u.state };
    const known = CROPS.some((c) => c.name === v.crop_name);
    return `<div class="form-error" id="pf-err"></div>
    <form id="product-form" class="form-grid">
      <label class="field"><span class="req">Crop name</span>${UI.select("crop_name", [...CROPS.map((c) => ({ value: c.name, label: c.emoji + " " + c.name })), { value: "Other", label: "🌱 Other agricultural product" }], known ? v.crop_name : "Other")}</label>
      <label class="field" id="other-wrap" style="${known ? "display:none" : ""}"><span class="req">Product name</span><input type="text" name="other_crop" value="${known ? "" : UI.esc(v.crop_name)}"></label>
      <label class="field"><span class="req">Product category</span>${UI.select("category", CATEGORIES, v.category)}</label>
      <label class="field"><span class="req">Available quantity</span><input type="number" name="quantity" min="0.01" step="any" value="${v.quantity ?? ""}" required></label>
      <label class="field"><span class="req">Quantity unit</span>${UI.select("unit", UNITS, v.unit, p && Svc.liveBids(p.id).length ? "disabled" : "")}</label>
      <label class="field"><span class="req">Product quality</span>${UI.select("quality", QUALITIES, v.quality)}</label>
      <label class="field"><span class="req">Harvest date</span><input type="date" name="harvest_date" value="${v.harvest_date}" required></label>
      <label class="field"><span class="req">Expected price (₹ per unit)</span><input type="number" name="expected_price" min="0.01" step="0.01" value="${v.expected_price ?? ""}" required><small id="price-hint"></small></label>
      <label class="field"><span class="req">Minimum acceptable price (₹ per unit)</span><input type="number" name="min_price" min="0.01" step="0.01" value="${v.min_price ?? ""}" required><small>Bids below this are not allowed</small></label>
      <label class="field"><span class="req">Village</span><input type="text" name="village" value="${UI.esc(v.village)}" required></label>
      <label class="field"><span class="req">District</span><input type="text" name="district" value="${UI.esc(v.district)}" required></label>
      <label class="field"><span class="req">State</span>${UI.select("state", INDIAN_STATES, v.state)}</label>
      ${p ? "" : `<label class="field"><span class="req">Auction duration</span>${UI.select("duration_hours", AUCTION_DURATIONS.map((d) => ({ value: d.hours, label: d.label })), 24)}</label>`}
      <label class="field full"><span>Description</span><textarea name="description" placeholder="Variety, packing, storage, pickup details…">${UI.esc(v.description || "")}</textarea></label>
      <div class="field full"><span style="font-weight:600;font-size:.9rem">Product image</span>
        <div class="row"><div id="img-preview">${p ? UI.thumb(p, "sm") : ""}</div><input type="file" name="image_file" accept="image/*"><input type="hidden" name="image">${p && p.image ? `<label class="check"><input type="checkbox" name="remove_image" value="1"> Remove photo</label>` : ""}</div>
        <small class="muted">A photo + description of 20+ characters earns +${REWARD_RULES.quality_listing.points} bonus points.</small></div>
      <div class="full form-actions"><button type="button" class="btn btn-outline" data-cancel>${t("cancel")}</button><button class="btn btn-primary" type="submit">${p ? t("save") : "Publish listing"}</button></div>
    </form>`;
  },

  openProductForm(u, p) {
    UI.modal(p ? "Edit product" : "Add agricultural product", this.productForm(p, u), (m, close) => {
      const form = m.querySelector("#product-form");
      const crop = form.crop_name, other = m.querySelector("#other-wrap");
      const hint = () => {
        const name = crop.value, unit = form.unit.value;
        if (!CROP_BASE[name]) { m.querySelector("#price-hint").textContent = ""; return; }
        const avg = Market.avgLatest(name, { state: form.state.value }) || Market.avgLatest(name);
        m.querySelector("#price-hint").textContent = `Sample market avg ≈ ${UI.money(Market.perUnitFromQuintal(avg, unit))}/${unit} (not live)`;
      };
      crop.onchange = () => { other.style.display = crop.value === "Other" ? "" : "none"; const c = CROPS.find((x) => x.name === crop.value); if (c) form.category.value = c.category; hint(); };
      form.unit.onchange = hint; form.state.onchange = hint; hint();
      form.image_file.onchange = async () => {
        try { const data = await UI.readImage(form.image_file.files[0]); form.image.value = data; m.querySelector("#img-preview").innerHTML = `<img class="thumb thumb-sm" src="${data}" alt="preview">`; }
        catch (e) { UI.toast(e.message, "error"); form.image_file.value = ""; }
      };
      m.querySelector("[data-cancel]").onclick = close;
      form.onsubmit = (e) => {
        e.preventDefault();
        const f = UI.formData(form);
        delete f.image_file;
        if (p && !f.unit) f.unit = p.unit;
        try {
          if (p) { Svc.updateProduct(u, p.id, f); close(); UI.toast("Listing updated."); }
          else { const np = Svc.createProduct(u, f); close(); UI.toast(`Published! Buyers have been notified. +${REWARD_RULES.product_listed.points} points.`); App.go("#/product/" + np.id); }
        } catch (ex) { m.querySelector("#pf-err").textContent = ex.message; m.querySelector(".modal").scrollTop = 0; }
      };
    });
  },

  liveTab(u) {
    const rows = DB.where("products", (p) => p.farmer_id === u.id && p.status === "active");
    return `<div class="page-title"><h2>${t("t_live")}</h2><span class="small muted"><span class="live-dot"></span>Updates instantly when buyers bid</span></div>
      <div class="grid g2">${rows.map((p) => { const bids = Svc.liveBids(p.id); const top = bids[0]; return `<a class="card product-card" href="#/product/${p.id}">
        <div class="row">${UI.thumb(p, "sm")}<div class="grow"><h3>${UI.esc(p.crop_name)}</h3><span class="small muted">${UI.num(p.quantity)} ${p.unit} · min ${UI.money(p.min_price)}/${p.unit}</span></div></div>
        <div class="ticker mb0"><div><b>${top ? UI.money(top.amount) : "—"}</b><span>Highest</span></div><div><b>${bids.length}</b><span>Bids</span></div><div><b ${Svc.isOpen(p) ? `data-countdown="${p.auction_end_at}"` : ""}>${Svc.isOpen(p) ? UI.countdown(p.auction_end_at) : "Ended"}</b><span>Time left</span></div></div>
        ${top ? `<span class="small">Leader: <b>${UI.esc(Svc.userName(top.buyer_id))}</b></span>` : `<span class="small muted">No bids yet</span>`}
      </a>`; }).join("") || UI.empty("📈", "No active listings.", `<a class="btn btn-primary" href="#/farmer/products?add=1">${t("add_product")}</a>`)}</div>`;
  },

  offers(u) {
    const products = DB.where("products", (p) => p.farmer_id === u.id && p.status === "active").filter((p) => Svc.liveBids(p.id).length);
    return `<div class="page-title"><h2>${t("t_offers")}</h2><span class="small muted">Compare offers and accept the most suitable one</span></div>
      ${products.map((p) => { const bids = Svc.liveBids(p.id); return `<div class="card" style="margin-bottom:16px"><div class="row-between"><h3 class="mb0">${UI.crop(p.crop_name).emoji} ${UI.esc(p.crop_name)} · ${UI.num(p.quantity)} ${p.unit}</h3><a class="btn btn-outline btn-sm" href="#/product/${p.id}">Open live view</a></div>
        <div class="table-wrap mt"><table class="table"><thead><tr><th>Buyer</th><th>Bid</th><th>Qty</th><th>Total value</th><th>vs. minimum</th><th>Delivery</th><th>Time</th><th></th></tr></thead><tbody>
        ${bids.map((b, i) => `<tr class="${i === 0 ? "lead-row" : ""}"><td><b>${UI.esc(Svc.userName(b.buyer_id))}</b>${DB.get("users", b.buyer_id).is_verified ? ' <span title="Verified buyer">✔️</span>' : ""}</td><td class="nowrap">${UI.money(b.amount)}/${p.unit}</td><td class="nowrap">${UI.num(b.quantity)} ${p.unit}</td><td class="nowrap"><b>${UI.money(b.amount * b.quantity)}</b></td><td class="nowrap" style="color:var(--green-700)">+${Math.round(((b.amount - p.min_price) / p.min_price) * 100)}%</td><td class="small">${UI.esc(b.delivery || "—")}</td><td class="small nowrap">${UI.ago(b.updated_at)}</td>
          <td><div class="actions"><button class="btn btn-primary btn-sm" data-accept="${b.id}">${t("accept")}</button><button class="btn btn-danger btn-sm" data-reject="${b.id}">${t("reject")}</button></div></td></tr>`).join("")}
        </tbody></table></div></div>`; }).join("") || `<div class="card">${UI.empty("💰", "No offers on your active listings yet.")}</div>`}`;
  },

  accepted(u) {
    const ids = new Set(DB.where("products", (p) => p.farmer_id === u.id).map((p) => p.id));
    const bids = DB.where("bids", (b) => ids.has(b.product_id) && b.status === "accepted").reverse();
    return `<div class="page-title"><h2>${t("t_accepted")}</h2></div><div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Crop</th><th>Buyer</th><th>Price</th><th>Quantity</th><th>Total</th><th>Payment</th></tr></thead><tbody>
      ${bids.map((b) => { const p = DB.get("products", b.product_id), txn = DB.all("transactions").find((t) => t.bid_id === b.id); return `<tr><td><a href="#/product/${p.id}">${UI.esc(p.crop_name)}</a></td><td>${UI.esc(Svc.userName(b.buyer_id))}</td><td>${UI.money(b.amount)}/${p.unit}</td><td>${UI.num(b.quantity)} ${p.unit}</td><td><b>${UI.money(b.amount * b.quantity)}</b></td><td>${txn ? UI.badge(txn.status) : ""}</td></tr>`; }).join("") || `<tr><td colspan="6">${UI.empty("✅", "No accepted bids yet.")}</td></tr>`}
      </tbody></table></div></div>`;
  },

  history(u) {
    const txns = DB.where("transactions", (t) => t.farmer_id === u.id).reverse();
    return `<div class="page-title"><h2>${t("t_history")}</h2></div><div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Transaction</th><th>Crop</th><th>Buyer</th><th>Qty × Price</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
      ${txns.map((t) => `<tr><td class="small">${t.code}<div class="muted">${UI.dateTime(t.created_at)}</div></td><td>${UI.esc(t.crop_name)}</td><td>${UI.esc(Svc.userName(t.buyer_id))}</td><td class="nowrap">${UI.num(t.quantity)} ${t.unit} × ${UI.money(t.price_per_unit)}</td><td class="nowrap"><b>${UI.money(t.total_amount)}</b></td><td>${UI.badge(t.status)}</td><td><button class="btn btn-ghost btn-sm" data-receipt="${t.id}">Receipt</button></td></tr>`).join("") || `<tr><td colspan="7">${UI.empty("🧾", "No transactions yet. Accept a bid to create one.")}</td></tr>`}
      </tbody></table></div></div>`;
  },

  insights(u) {
    const grown = [...new Set([...(u.crops_grown || "").split(/[,;]/).map((s) => s.trim()), ...DB.where("products", (p) => p.farmer_id === u.id).map((p) => p.crop_name)])]
      .map((c) => CROPS.find((x) => x.name.toLowerCase() === c.toLowerCase())?.name).filter((c) => c && CROP_BASE[c]);
    const crops = grown.length ? [...new Set(grown)] : ["Tomato", "Onion", "Rice"];
    return `<div class="page-title"><h2>${t("t_insights")}</h2>${UI.sample("Sample dataset, not live prices")}</div>
      <div class="grid g2">${crops.map((c) => {
        const s = Market.averageSeries(c, { state: u.state }, 30).length ? Market.averageSeries(c, { state: u.state }, 30) : Market.averageSeries(c, {}, 30);
        const ch = Market.changePct(s, 7);
        const best = Market.recommend({ crop: c, state: u.state, district: u.district })[0];
        return `<div class="card"><div class="row-between"><h3 class="mb0">${UI.crop(c).emoji} ${c}</h3><span class="badge ${ch >= 0 ? "badge-ok" : "badge-error"}">${ch >= 0 ? "▲" : "▼"} ${Math.abs(ch)}% (7d)</span></div>
          <p class="mb0 mt"><span class="price-big">${UI.money(s[s.length - 1].modal)}</span><span class="muted small">/quintal avg</span></p>
          ${Charts.line([{ name: c, values: s.map((r) => r.modal) }], s.map((r) => Charts.shortDate(r.date)), { height: 160, valuePrefix: "₹" })}
          <p class="small mb0">Suggested market: <b>${UI.esc(best.market)}</b> (${UI.money(best.modal)}/q)</p></div>`;
      }).join("")}</div>
      <p class="mt"><a class="btn btn-outline" href="#/market">Open full market intelligence dashboard →</a></p>`;
  },

  ai(u) {
    const tips = [];
    DB.where("products", (p) => p.farmer_id === u.id && p.status === "active").forEach((p) => {
      const bids = Svc.liveBids(p.id), top = bids[0];
      if (CROP_BASE[p.crop_name]) {
        const avgQ = Market.avgLatest(p.crop_name, { state: p.state }) || Market.avgLatest(p.crop_name);
        const avg = Market.perUnitFromQuintal(avgQ, p.unit);
        if (top) {
          const diff = Math.round(((top.amount - avg) / avg) * 100);
          tips.push(diff >= 0 ? ["💰", `${p.crop_name}: the top bid (${UI.money(top.amount)}/${p.unit}) is ${diff}% above the sample market average (${UI.money(avg)}/${p.unit}). It could be a good offer to accept.`, `#/product/${p.id}`]
            : ["⏳", `${p.crop_name}: the top bid is ${-diff}% below the sample market average (${UI.money(avg)}/${p.unit}). If time is left, waiting for more bids may help.`, `#/product/${p.id}`]);
        } else tips.push(["📣", `${p.crop_name}: no bids yet. Your expected price is ${UI.money(p.expected_price)}/${p.unit} and the sample market average is ${UI.money(avg)}/${p.unit}.`, `#/product/${p.id}`]);
        const fc = Market.forecast(Market.averageSeries(p.crop_name, {}, 60), 7);
        if (fc) tips.push(["📊", `${p.crop_name}: the 7-day price estimate is ${fc.slopePerDay >= 0 ? "slightly rising" : "slightly falling"} (${fc.slopePerDay >= 0 ? "+" : ""}${fc.slopePerDay} ₹/q per day). This is an estimate only, not a guarantee.`, "#/market?crop=" + p.crop_name]);
      }
      if (!p.image) tips.push(["📷", `Add a photo to your ${p.crop_name} listing. Listings with photos build buyer trust and earn +${REWARD_RULES.quality_listing.points} points.`, "#/farmer/products"]);
      if (!Svc.isOpen(p) && top) tips.push(["⏰", `Bidding on ${p.crop_name} has ended. Accept the best offer (${UI.money(top.amount)}/${p.unit}) or close the listing.`, `#/product/${p.id}`]);
    });
    const crop = (u.crops_grown || "").split(",")[0]?.trim();
    const c = CROPS.find((x) => x.name.toLowerCase() === (crop || "").toLowerCase());
    if (c && CROP_BASE[c.name]) { const r = Market.recommend({ crop: c.name, state: u.state, district: u.district })[0]; tips.push(["📍", `Best market for your ${c.name} (sample data): ${r.market}, ${r.reasons.join(", ")}.`, "#/market?crop=" + c.name]); }
    const pts = Svc.points(u.id).balance;
    const offer = DB.where("company_offers", (o) => o.is_active && o.points_required <= pts)[0];
    if (offer) tips.push(["🎁", `You have ${pts} points, enough for “${offer.title}”.`, "#/farmer/rewards"]);
    return `<div class="page-title"><h2>${t("t_ai")}</h2><a class="btn btn-primary" href="#/assistant">Ask AgriBot</a></div>
      <div class="card">${tips.map(([i, txt, link]) => `<a class="list-item" href="${link}" style="text-decoration:none;color:inherit"><span style="font-size:1.4rem">${i}</span><div class="grow">${UI.esc(txt)}</div><span>→</span></a>`).join("") || UI.empty("🤖", "List a product to get personalised recommendations.")}</div>
      <p class="small muted mt">Recommendations use your real listings and bids plus the sample market dataset. Predictions are estimates, never guarantees.</p>`;
  },

  mount(root, ctx) {
    const u = ctx.user;
    const add = root.querySelector("#add-product");
    if (add) add.onclick = () => this.openProductForm(u);
    if (ctx.params.tab === "products" && ctx.query.add === "1") { history.replaceState(null, "", "#/farmer/products"); setTimeout(() => this.openProductForm(u), 50); }
    root.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => this.openProductForm(u, DB.get("products", b.dataset.edit))));
    root.querySelectorAll("[data-close]").forEach((b) => (b.onclick = async () => { if (await UI.confirm("Close listing?", "Active bids will be rejected and buyers notified.", "Close")) attempt(() => Svc.closeProduct(u, b.dataset.close), "Listing closed."); }));
    root.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => { if (await UI.confirm("Delete listing?", "This cannot be undone.", "Delete")) attempt(() => Svc.deleteProduct(u, b.dataset.del), "Listing deleted."); }));
    root.querySelectorAll("[data-accept]").forEach((b) => (b.onclick = async () => {
      const bid = DB.get("bids", b.dataset.accept), p = DB.get("products", bid.product_id);
      if (!(await UI.confirm("Accept this bid?", `Accept ${UI.esc(Svc.userName(bid.buyer_id))}'s bid of <b>${UI.money(bid.amount)}/${p.unit}</b> × ${UI.num(bid.quantity)} ${p.unit} = <b>${UI.money(bid.amount * bid.quantity)}</b>? Other bids will be rejected.`, "Accept bid"))) return;
      const txn = attempt(() => Svc.acceptBid(u, bid.id));
      if (txn) UI.toast(txn.status === "completed" ? `Sold! ${txn.code} completed.` : `Accepted. Waiting for buyer payment.`);
    }));
    root.querySelectorAll("[data-reject]").forEach((b) => (b.onclick = async () => { if (await UI.confirm("Reject this bid?", "The buyer will be notified.", "Reject")) attempt(() => Svc.rejectBid(u, b.dataset.reject), "Bid rejected."); }));
    root.querySelectorAll("[data-receipt]").forEach((b) => (b.onclick = () => Pages.buyer.receipt(DB.get("transactions", b.dataset.receipt))));
    Pages.rewards.mount && Pages.rewards.mount(root, ctx);
    Pages.profile.mount && root.querySelector("#profile-form") && Pages.profile.mount(root, ctx);
  },
};
