/* Equipment marketplace, cart, demo orders with tracking, and farmer rewards.
   All equipment products and company offers are SAMPLE data. */

Pages.equipment = {
  compare: new Set(),

  render(ctx) {
    const q = (ctx.query.q || "").toLowerCase(), cat = ctx.query.cat || "";
    const u = ctx.user;
    const items = DB.where("equipment", (e) => e.is_active && (!cat || e.category === cat) &&
      (!q || (e.name + " " + e.brand + " " + e.description).toLowerCase().includes(q)));
    const pts = u && u.role === "farmer" ? Svc.points(u.id).balance : null;
    return `<div class="container section">
      <div class="page-title"><div><span class="eyebrow">Equipment marketplace</span><h1 style="font-size:2rem">Seeds, tools &amp; machinery</h1>
        <p class="muted mt0">Use your reward points for discounts. ${UI.sample("All products and offers are sample data")}</p></div>
        ${pts !== null ? `<div class="card card-flat"><b>${pts}</b> reward points available</div>` : ""}</div>
      <form id="eq-filter" class="row" style="margin-bottom:14px">
        <input type="search" name="q" placeholder="Search products or brands" value="${UI.esc(ctx.query.q || "")}" style="flex:2;min-width:200px" aria-label="Search">
        ${UI.select("cat", { "": "All categories", ...EQUIP_CATEGORIES }, cat, 'style="flex:1;min-width:160px" aria-label="Category"')}
        <button class="btn btn-primary">${t("search")}</button>
      </form>
      <div class="tabs">${[["", "All"], ...Object.entries(EQUIP_CATEGORIES)].map(([k, l]) => `<a class="tab ${cat === k ? "active" : ""}" href="#/equipment?cat=${k}${q ? "&q=" + encodeURIComponent(q) : ""}">${l}</a>`).join("")}</div>
      <div class="row-between" style="margin-bottom:12px"><span class="muted small">${items.length} product(s)</span>
        <button class="btn btn-outline btn-sm" id="compare-btn" ${this.compare.size < 2 ? "disabled" : ""}>Compare selected (${this.compare.size})</button></div>
      <div class="grid g3">${items.map((e) => this.card(e)).join("") || UI.empty("🔍", "No products match your search.")}</div>
      ${this.offersSection(u)}
    </div>`;
  },

  card(e) {
    const off = Math.round((1 - e.discounted_price / e.original_price) * 100);
    return `<div class="card product-card photo-card">
      <div class="photo-wrap">${Img.tag(EQUIP_PHOTOS[e.category], { w: 600, cls: "thumb thumb-md", emoji: e.icon || "🛠️" })}<span class="photo-icon">${e.icon || "🛠️"}</span>${e.is_sample ? `<span class="photo-tag">${UI.sample("Sample product")}</span>` : ""}</div>
      <h3>${UI.esc(e.name)}</h3>
      <div class="muted small">${UI.esc(e.brand)} · ${UI.esc(EQUIP_CATEGORIES[e.category])}</div>
      <div class="row"><s class="muted">${UI.money(e.original_price)}</s><b style="font-size:1.2rem;color:var(--green-900)">${UI.money(e.discounted_price)}</b>${off > 0 ? `<span class="badge badge-ok">${off}% off</span>` : ""}</div>
      ${e.offer ? `<div class="small">🏷️ ${UI.esc(e.offer)} ${UI.sample("Demo offer")}</div>` : ""}
      <div class="small muted">Use up to <b>${e.max_points}</b> points · ${e.stock > 0 ? e.stock + " in stock" : "<b style='color:var(--danger)'>Out of stock</b>"}</div>
      <div class="row" style="margin-top:auto">
        <button class="btn btn-primary btn-sm" data-add="${e.id}" ${e.stock ? "" : "disabled"}>Add to cart</button>
        <button class="btn btn-ghost btn-sm" data-details="${e.id}">Details</button>
        <label class="check small"><input type="checkbox" data-compare="${e.id}" ${this.compare.has(e.id) ? "checked" : ""}> Compare</label>
      </div>
    </div>`;
  },

  offersSection(u) {
    const offers = DB.where("company_offers", (o) => o.is_active);
    if (!offers.length) return "";
    return `<div class="section-head mt" style="margin-top:48px"><span class="eyebrow">Company-sponsored offers</span><h2>Redeem reward points for vouchers</h2></div>
      <div class="grid g3">${offers.map((o) => `<div class="card">
        <div class="row-between"><b>${UI.esc(o.company_name)}</b>${o.is_sample ? UI.sample("Demo offer") : ""}</div>
        <h3 style="margin-top:8px">${UI.esc(o.title)}</h3><p class="muted small">${UI.esc(o.description || "")}</p>
        <div class="kv"><span>Needs</span><b>${o.points_required} points</b></div><div class="kv"><span>Valid until</span><b>${UI.date(o.valid_until)}</b></div>
        ${u && u.role === "farmer" ? `<button class="btn btn-gold btn-sm mt" data-claim="${o.id}">Redeem points</button>` : `<p class="small muted mt">Farmers can redeem this with reward points.</p>`}
      </div>`).join("")}</div>`;
  },

  details(e) {
    UI.modal(e.name, `<div class="row" style="align-items:flex-start"><div class="thumb thumb-md" style="background:var(--green-100);font-size:3rem">${e.icon}</div>
      <div style="flex:1"><p>${UI.esc(e.description)}</p>
      <div class="kv"><span>Brand</span><b>${UI.esc(e.brand)}</b></div><div class="kv"><span>Category</span><b>${UI.esc(EQUIP_CATEGORIES[e.category])}</b></div>
      <div class="kv"><span>Original price</span><b><s>${UI.money(e.original_price)}</s></b></div><div class="kv"><span>Discounted price</span><b>${UI.money(e.discounted_price)}</b></div>
      <div class="kv"><span>Available offer</span><b>${UI.esc(e.offer || "—")}</b></div><div class="kv"><span>Reward point discount</span><b>up to ${e.max_points} points (₹${e.max_points * POINT_VALUE_RUPEES})</b></div>
      <div class="kv"><span>Stock</span><b>${e.stock}</b></div>
      ${e.is_sample ? `<p class="mt">${UI.sample("Sample product for the demo")}</p>` : ""}</div></div>
      <div class="form-actions"><button class="btn btn-primary" id="m-add" ${e.stock ? "" : "disabled"}>Add to cart</button></div>`,
      (m, close) => { m.querySelector("#m-add").onclick = () => { if (this.add(e.id)) close(); }; });
  },

  add(id) {
    const u = Auth.current();
    if (!u) { UI.toast("Please log in to shop.", "error"); location.hash = "#/login"; return false; }
    if (u.role === "admin") { UI.toast("Admins cannot place orders.", "error"); return false; }
    return attempt(() => Svc.addToCart(u, id, 1), "Added to cart 🛒");
  },

  showCompare() {
    const items = [...this.compare].map((id) => DB.get("equipment", id)).filter(Boolean);
    const row = (label, fn) => `<tr><th>${label}</th>${items.map((e) => `<td>${fn(e)}</td>`).join("")}</tr>`;
    UI.modal("Compare products", `<div class="table-wrap"><table class="table"><tbody>
      ${row("Product", (e) => `<b>${UI.esc(e.name)}</b>`)}${row("Brand", (e) => UI.esc(e.brand))}${row("Category", (e) => EQUIP_CATEGORIES[e.category])}
      ${row("Original price", (e) => UI.money(e.original_price))}${row("Discounted price", (e) => `<b>${UI.money(e.discounted_price)}</b>`)}
      ${row("Savings", (e) => UI.money(e.original_price - e.discounted_price))}${row("Max points usable", (e) => e.max_points)}
      ${row("Offer", (e) => UI.esc(e.offer || "—"))}${row("Stock", (e) => e.stock)}${row("", (e) => `<button class="btn btn-primary btn-sm" data-cadd="${e.id}">Add to cart</button>`)}
    </tbody></table></div><p class="small muted">Sample products for demonstration.</p>`,
      (m) => m.querySelectorAll("[data-cadd]").forEach((b) => (b.onclick = () => this.add(Number(b.dataset.cadd)))));
  },

  mount(root, ctx) {
    root.querySelector("#eq-filter").onsubmit = (e) => {
      e.preventDefault();
      const f = UI.formData(e.target);
      App.go(`#/equipment?q=${encodeURIComponent(f.q)}&cat=${f.cat}`);
    };
    root.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => this.add(Number(b.dataset.add))));
    root.querySelectorAll("[data-details]").forEach((b) => (b.onclick = () => this.details(DB.get("equipment", b.dataset.details))));
    root.querySelectorAll("[data-compare]").forEach((c) => (c.onchange = () => {
      const id = Number(c.dataset.compare);
      if (c.checked) {
        if (this.compare.size >= 3) { c.checked = false; return UI.toast("You can compare up to 3 products.", "error"); }
        this.compare.add(id);
      } else this.compare.delete(id);
      const btn = root.querySelector("#compare-btn");
      btn.textContent = `Compare selected (${this.compare.size})`;
      btn.disabled = this.compare.size < 2;
    }));
    root.querySelector("#compare-btn").onclick = () => this.showCompare();
    root.querySelectorAll("[data-claim]").forEach((b) => (b.onclick = async () => {
      const o = DB.get("company_offers", b.dataset.claim);
      if (!(await UI.confirm("Redeem offer", `Use <b>${o.points_required} points</b> for “${UI.esc(o.title)}”?`, "Redeem"))) return;
      const v = attempt(() => Svc.claimOffer(ctx.user, o.id));
      if (v) UI.modal("Voucher ready 🎉", `<div class="receipt"><div class="kv"><span>Voucher code</span><b>${v.code}</b></div><div class="kv"><span>Offer</span><b>${UI.esc(v.title)}</b></div><div class="kv"><span>Company</span><b>${UI.esc(v.company)}</b></div></div><p class="small muted mt">Demo voucher for the hackathon prototype.</p>`);
    }));
  },
};

Pages.cart = {
  roles: ["farmer", "buyer"],
  render(ctx) {
    const u = DB.get("users", ctx.user.id);
    const s = Svc.cartSummary(u);
    if (!s.items.length) return `<div class="container section"><h1 style="font-size:2rem">Your cart</h1>${UI.empty("🛒", "Your cart is empty.", `<a class="btn btn-primary" href="#/equipment">Browse equipment</a>`)}</div>`;
    return `<div class="container section"><h1 style="font-size:2rem">Your cart</h1>
      <div class="grid g-main" style="align-items:start">
        <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>
          ${s.items.map((c) => `<tr><td>${c.e.icon} <b>${UI.esc(c.e.name)}</b><div class="small muted">${UI.esc(c.e.brand)}</div></td><td>${UI.money(c.e.discounted_price)}</td>
            <td><input type="number" min="0" max="${c.e.stock}" value="${c.quantity}" data-qty="${c.id}" style="width:70px" aria-label="Quantity"></td>
            <td>${UI.money(c.e.discounted_price * c.quantity)}</td><td><button class="btn btn-ghost btn-sm" data-remove="${c.id}" aria-label="Remove">✕</button></td></tr>`).join("")}
        </tbody></table></div></div>
        <form class="card stack" id="order-form">
          <h3>Order summary</h3>
          <div class="kv"><span>Subtotal</span><b>${UI.money(s.subtotal)}</b></div>
          ${u.role === "farmer" ? `<label class="field"><span>Use reward points (you have ${s.balance}, max ${s.usablePoints} on this order)</span>
            <input type="number" name="points" min="0" max="${s.usablePoints}" value="${s.usablePoints}" id="pts"></label>
            <div class="kv"><span>Points discount</span><b id="disc">−${UI.money(s.usablePoints * POINT_VALUE_RUPEES)}</b></div>` : `<p class="small muted">Reward points are available to farmers.</p>`}
          <div class="kv" style="font-size:1.1rem"><span>Total</span><b id="total">${UI.money(s.subtotal - (u.role === "farmer" ? s.usablePoints : 0))}</b></div>
          <label class="field"><span class="req">Delivery address</span><textarea name="address" rows="2" required>${UI.esc(u.role === "farmer" ? `${u.farming_location || ""}, ${u.village}, ${u.district}, ${u.state}` : u.business_location || "")}</textarea></label>
          <div class="hint small">This is a <b>demo order</b>: payment is “pay on delivery” and no real money is charged.</div>
          <button class="btn btn-primary btn-block">Place demo order</button>
        </form>
      </div></div>`;
  },
  mount(root, ctx) {
    const u = ctx.user;
    root.querySelectorAll("[data-qty]").forEach((i) => (i.onchange = () => { attempt(() => Svc.setCartQty(u, i.dataset.qty, i.value)); App.render(false); }));
    root.querySelectorAll("[data-remove]").forEach((b) => (b.onclick = () => { attempt(() => Svc.setCartQty(u, b.dataset.remove, 0), "Removed from cart"); App.render(false); }));
    const pts = root.querySelector("#pts");
    if (pts) pts.oninput = () => {
      const s = Svc.cartSummary(DB.get("users", u.id));
      const p = Math.max(0, Math.min(s.usablePoints, Math.floor(Number(pts.value) || 0)));
      root.querySelector("#disc").textContent = "−" + UI.money(p * POINT_VALUE_RUPEES);
      root.querySelector("#total").textContent = UI.money(s.subtotal - p * POINT_VALUE_RUPEES);
    };
    const form = root.querySelector("#order-form");
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      const o = attempt(() => Svc.placeOrder(u, UI.formData(form)), "Demo order placed ✅");
      if (o) App.go("#/orders");
    };
  },
};

Pages.orders = {
  roles: ["farmer", "buyer"],
  STEPS: ["placed", "processing", "shipped", "delivered"],
  render(ctx) {
    const orders = DB.where("orders", (o) => o.user_id === ctx.user.id).reverse();
    return `<div class="container section"><div class="page-title"><div><span class="eyebrow">Equipment</span><h1 style="font-size:2rem">My orders &amp; purchase history</h1></div><a class="btn btn-outline" href="#/equipment">Continue shopping</a></div>
      ${orders.map((o) => this.orderCard(o)).join("") || UI.empty("📦", "No orders yet.", `<a class="btn btn-primary" href="#/equipment">Browse equipment</a>`)}</div>`;
  },
  orderCard(o) {
    const idx = this.STEPS.indexOf(o.status);
    return `<div class="card mt"><div class="row-between"><div><b>${o.number}</b> <span class="muted small">· ${UI.dateTime(o.created_at)}</span></div>${UI.badge(o.status)}</div>
      ${o.status === "cancelled" ? `<p class="muted small mt">This order was cancelled.${o.points_used ? ` ${o.points_used} points were returned.` : ""}</p>` :
      `<div class="track">${this.STEPS.map((s, i) => `<div class="${i <= idx ? "done" : ""}">${s[0].toUpperCase() + s.slice(1)}</div>`).join("")}</div>`}
      <div class="table-wrap"><table class="table"><tbody>${o.items.map((it) => `<tr><td>${UI.esc(it.name)}</td><td>× ${it.quantity}</td><td>${UI.money(it.unit_price * it.quantity)}</td></tr>`).join("")}</tbody></table></div>
      <div class="row-between mt"><div class="small muted">Subtotal ${UI.money(o.subtotal)}${o.points_used ? ` · ${o.points_used} points (−${UI.money(o.points_discount)})` : ""} · ${UI.esc(o.payment)}</div>
        <div class="row"><b>Total ${UI.money(o.total)}</b>${["placed", "processing"].includes(o.status) ? `<button class="btn btn-ghost btn-sm" data-cancel="${o.id}">Cancel order</button>` : ""}</div></div>
    </div>`;
  },
  mount(root, ctx) {
    root.querySelectorAll("[data-cancel]").forEach((b) => (b.onclick = async () => {
      if (await UI.confirm("Cancel order", "Cancel this demo order? Any reward points used will be returned.", "Cancel order")) attempt(() => Svc.cancelOrder(ctx.user, b.dataset.cancel), "Order cancelled");
    }));
  },
};

// Farmer reward dashboard (shown inside the farmer dashboard "Reward Points" tab)
Pages.rewards = {
  content(u) {
    const p = Svc.points(u.id);
    const vouchers = DB.where("vouchers", (v) => v.farmer_id === u.id).reverse();
    return `<div class="page-title"><div><h2>${t("t_rewards")}</h2><p class="muted mt0">Reward points are platform loyalty credits — not cash, loans or withdrawable credit.</p></div><a class="btn btn-gold" href="#/equipment">Redeem in equipment store</a></div>
      <div class="stats">${UI.statCard("🎁", p.balance, "Total available points")}${UI.statCard("⬆️", p.earned, "Points earned")}${UI.statCard("⬇️", p.redeemed, "Points redeemed")}${UI.statCard("🎟️", vouchers.length, "Vouchers claimed")}</div>
      <div class="grid g2">
        <div class="card"><h3>How to earn</h3>${Object.values(REWARD_RULES).map((r) => `<div class="kv"><span>${r.label}</span><b>+${r.points}${r.per === "day" ? " / day" : r.per === "once" ? " (once)" : ""}</b></div>`).join("")}
          <p class="small muted mt">Each reward can be claimed only once for the same action, so points cannot be duplicated.</p></div>
        <div class="card"><h3>Available rewards</h3>${DB.where("company_offers", (o) => o.is_active).map((o) => `<div class="list-item"><div class="grow"><div class="title">${UI.esc(o.title)}</div><div class="small muted">${UI.esc(o.company_name)} · ${o.points_required} points ${o.is_sample ? UI.sample("Demo") : ""}</div></div>
          <button class="btn btn-gold btn-sm" data-rclaim="${o.id}" ${p.balance < o.points_required || vouchers.some((v) => v.offer_id === o.id) ? "disabled" : ""}>${vouchers.some((v) => v.offer_id === o.id) ? "Claimed" : "Redeem"}</button></div>`).join("")}
          <p class="small muted mt">You can also use points as a discount on seeds, fertilizers, tools and machinery at checkout (1 point = ₹${POINT_VALUE_RUPEES}).</p></div>
      </div>
      ${vouchers.length ? `<div class="card mt"><h3>My vouchers</h3>${vouchers.map((v) => `<div class="kv"><span>${UI.esc(v.title)} · ${UI.esc(v.company)}</span><b>${v.code}</b></div>`).join("")}</div>` : ""}
      <div class="card mt"><h3>Reward history</h3><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Activity</th><th>Points</th></tr></thead><tbody>
        ${p.rows.map((r) => `<tr><td>${UI.dateTime(r.created_at)}</td><td>${UI.esc(r.description)}</td><td><b style="color:${r.points > 0 ? "var(--green-700)" : "var(--danger)"}">${r.points > 0 ? "+" : ""}${r.points}</b></td></tr>`).join("")}
      </tbody></table></div></div>`;
  },
  mount(root, ctx) {
    root.querySelectorAll("[data-rclaim]").forEach((b) => (b.onclick = async () => {
      const o = DB.get("company_offers", b.dataset.rclaim);
      if (!(await UI.confirm("Redeem offer", `Use <b>${o.points_required} points</b> for “${UI.esc(o.title)}”?`, "Redeem"))) return;
      const v = attempt(() => Svc.claimOffer(ctx.user, o.id));
      if (v) UI.toast(`Voucher ${v.code} claimed 🎉`);
    }));
  },
};
