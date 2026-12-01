/* Admin dashboard: users, buyer verification, listings, bids, transactions,
   rewards, equipment, offers, wallet records, orders, complaints, analytics.
   Only users with role "admin" can open these pages (roles check in the router). */

Pages.admin = {
  roles: ["admin"],
  tabs() {
    const open = DB.where("complaints", (c) => c.status !== "resolved").length;
    return [["overview", "📊", "Analytics"], ["farmers", "👨‍🌾", "Farmers"], ["buyers", "🏪", "Buyers"], ["listings", "🌾", "Listings"], ["bids", "📈", "Bidding activity"],
      ["transactions", "🧾", "Transactions"], ["rewards", "🎁", "Reward points"], ["equipment", "🛠️", "Equipment"], ["offers", "🏷️", "Company offers"],
      ["wallet", "👛", "Wallet records"], ["orders", "📦", "Equipment orders"], ["complaints", "📝", `Complaints${open ? ` (${open})` : ""}`], ["#/notifications", "🔔", "Notifications"]];
  },
  render(ctx) {
    const tab = ctx.params.tab || "overview";
    const fn = this["v_" + tab] || this.v_overview;
    return dashLayout(ctx.user, "#/admin", this.tabs(), tab, fn.call(this, ctx));
  },
  table(head, rows, empty = "Nothing to show yet.") {
    if (!rows.length) return UI.empty("📭", empty);
    return `<div class="table-wrap"><table class="table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  },
  title(t, sub = "", action = "") { return `<div class="page-title"><div><span class="eyebrow">Admin</span><h2>${t}</h2>${sub ? `<p class="muted mt0">${sub}</p>` : ""}</div>${action}</div>`; },

  v_overview() {
    const users = DB.all("users"), txns = DB.all("transactions"), prods = DB.all("products");
    const completed = txns.filter((t) => t.status === "completed");
    const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
    const bidsPerDay = days.map((d) => DB.where("bid_history", (h) => h.created_at.slice(0, 10) === d && ["placed", "increased"].includes(h.action)).length);
    const byCrop = {};
    prods.forEach((p) => { byCrop[p.crop_name] = (byCrop[p.crop_name] || 0) + 1; });
    const valueByCrop = {};
    completed.forEach((t) => { valueByCrop[t.crop_name] = (valueByCrop[t.crop_name] || 0) + t.total_amount; });
    return `${this.title("Platform analytics", "Live numbers from this demo's data.", `<button class="btn btn-danger btn-sm" id="reset-demo">Reset demo data</button>`)}
      <div class="stats">
        ${UI.statCard("👨‍🌾", users.filter((u) => u.role === "farmer").length, "Registered farmers")}
        ${UI.statCard("🏪", users.filter((u) => u.role === "buyer").length, "Registered buyers", users.filter((u) => u.role === "buyer" && !u.is_verified).length + " awaiting verification")}
        ${UI.statCard("🌾", prods.length, "Products listed", prods.filter((p) => p.status === "active").length + " active")}
        ${UI.statCard("✅", completed.length, "Successful transactions", UI.money(completed.reduce((s, t) => s + t.total_amount, 0)))}
        ${UI.statCard("📈", DB.where("bids", (b) => b.status === "active").length, "Live bids")}
      </div>
      <div class="grid g2">
        <div class="card"><h3>Bidding activity (14 days)</h3>${Charts.line([{ name: "Bids placed", values: bidsPerDay }], days.map(Charts.shortDate))}</div>
        <div class="card"><h3>Listings by crop</h3>${Charts.bar(Object.entries(byCrop).map(([label, value]) => ({ label, value })))}</div>
      </div>
      <div class="card mt"><h3>Sales value by crop (₹)</h3>${Charts.bar(Object.entries(valueByCrop).map(([label, value]) => ({ label, value })), { valuePrefix: "₹" })}</div>
      <p class="small muted mt">Browser storage used: ${DB.sizeKB()} KB. “Reset demo data” restores the original sample accounts and listings for everyone using this browser.</p>`;
  },

  userRows(role) {
    return DB.where("users", (u) => u.role === role).map((u) => `<tr>
      <td><b>${UI.esc(u.full_name)}</b><div class="small muted">${UI.esc(u.email)}</div></td><td>${u.mobile}</td>
      <td>${role === "farmer" ? `${UI.esc(u.village)}, ${UI.esc(u.district)}, ${UI.esc(u.state)}<div class="small muted">${UI.esc(u.crops_grown || "")}</div>` : `${UI.esc(BUYER_CATEGORIES[u.buyer_category] || "")}<div class="small muted">${UI.esc(u.business_location)}</div>`}</td>
      <td>${role === "farmer" ? Svc.points(u.id).balance + " pts" : UI.money(u.wallet_balance)}</td>
      <td>${u.is_active ? UI.badge("active") : UI.badge("inactive")} ${role === "buyer" ? UI.badge(u.is_verified ? "verified" : "unverified") : ""}</td>
      <td class="actions">${role === "buyer" ? `<button class="btn btn-outline btn-sm" data-verify="${u.id}" data-val="${u.is_verified ? 0 : 1}">${u.is_verified ? "Unverify" : "Verify"}</button>` : ""}
        <button class="btn btn-ghost btn-sm" data-active="${u.id}" data-val="${u.is_active ? 0 : 1}">${u.is_active ? "Deactivate" : "Activate"}</button></td></tr>`);
  },
  v_farmers() { return this.title("Registered farmers", "Farmer registration is always free.") + `<div class="card">${this.table(["Farmer", "Mobile", "Location / crops", "Points", "Status", ""], this.userRows("farmer"))}</div>`; },
  v_buyers() { return this.title("Registered buyers", "Verify genuine buyers so farmers can trust their bids.") + `<div class="card">${this.table(["Buyer", "Mobile", "Category / location", "Wallet (demo)", "Status", ""], this.userRows("buyer"))}</div>`; },

  v_listings() {
    const rows = DB.all("products").slice().reverse().map((p) => {
      const top = Svc.highest(p.id);
      return `<tr><td>${UI.crop(p.crop_name).emoji} <a href="#/product/${p.id}"><b>${UI.esc(p.crop_name)}</b></a><div class="small muted">#${p.id} · ${UI.esc(Svc.userName(p.farmer_id))}</div></td>
        <td>${UI.num(p.quantity)} ${p.unit}</td><td>${UI.money(p.min_price)} – ${UI.money(p.expected_price)}</td><td>${top ? UI.money(top.amount) : "—"}</td>
        <td>${UI.esc(p.district)}, ${UI.esc(p.state)}</td><td>${UI.badge(p.status === "active" && !Svc.isOpen(p) ? "ended" : p.status)}</td>
        <td class="actions">${p.status === "active" ? `<button class="btn btn-ghost btn-sm" data-withdraw="${p.id}">Withdraw</button>` : ""}</td></tr>`;
    });
    return this.title("Agricultural listings") + `<div class="card">${this.table(["Product", "Quantity", "Min – expected", "Highest bid", "Location", "Status", ""], rows)}</div>`;
  },

  v_bids() {
    const rows = DB.all("bid_history").slice().reverse().slice(0, 150).map((h) => {
      const p = DB.get("products", h.product_id);
      return `<tr><td>${UI.dateTime(h.created_at)}</td><td>${UI.esc(Svc.userName(h.buyer_id))}</td><td><a href="#/product/${h.product_id}">${UI.esc(p ? p.crop_name : "#" + h.product_id)}</a></td>
        <td>${UI.money(h.amount)}${p ? "/" + p.unit : ""}</td><td>${UI.num(h.quantity)}</td><td>${UI.badge({ placed: "placed", increased: "active", accepted: "accepted", rejected: "rejected", withdrawn: "withdrawn" }[h.action] || h.action)} <span class="small muted">${h.action}</span></td></tr>`;
    });
    return this.title("Bidding activity", "Complete bid history (latest 150 actions). Records are never deleted.") + `<div class="card">${this.table(["Time", "Buyer", "Listing", "Amount", "Qty", "Action"], rows)}</div>`;
  },

  v_transactions() {
    const rows = DB.all("transactions").slice().reverse().map((t) => `<tr><td><b>${t.code}</b><div class="small muted">${UI.dateTime(t.created_at)}</div></td>
      <td>${UI.esc(t.crop_name)} · ${UI.num(t.quantity)} ${t.unit}</td><td>${UI.esc(Svc.userName(t.farmer_id))}</td><td>${UI.esc(Svc.userName(t.buyer_id))}</td>
      <td><b>${UI.money(t.total_amount)}</b><div class="small muted">${UI.money(t.price_per_unit)}/${t.unit}</div></td><td>${UI.badge(t.status)}</td>
      <td class="actions">${["pending_payment", "completed"].includes(t.status) ? `<button class="btn btn-ghost btn-sm" data-cancel-txn="${t.id}">${t.status === "completed" ? "Cancel & refund" : "Cancel"}</button>` : ""}</td></tr>`);
    return this.title("Transactions", "Cancelling a completed transaction refunds the buyer's demo wallet.") + `<div class="card">${this.table(["Transaction", "Product", "Farmer", "Buyer", "Amount", "Status", ""], rows)}</div>`;
  },

  v_rewards() {
    const farmers = DB.where("users", (u) => u.role === "farmer");
    const recent = DB.all("reward_history").slice().reverse().slice(0, 40).map((r) => `<tr><td>${UI.dateTime(r.created_at)}</td><td>${UI.esc(Svc.userName(r.farmer_id))}</td><td>${UI.esc(r.description)}</td><td><b>${r.points > 0 ? "+" : ""}${r.points}</b></td></tr>`);
    return this.title("Reward points", "Points are loyalty credits, not cash.") + `<div class="grid g2" style="align-items:start">
      <form class="card stack" id="adjust-form"><h3>Adjust a farmer's points</h3>
        <label class="field"><span class="req">Farmer</span>${UI.select("farmer_id", farmers.map((f) => ({ value: f.id, label: `${f.full_name} (${Svc.points(f.id).balance} pts)` })), "")}</label>
        <label class="field"><span class="req">Points (use minus to deduct)</span><input type="number" name="delta" step="1" required></label>
        <label class="field"><span class="req">Reason</span><input name="reason" required placeholder="e.g. Participated in farmer training"></label>
        <button class="btn btn-primary">Apply</button></form>
      <div class="card"><h3>Reward rules (configurable in js/config.js)</h3>${Object.entries(REWARD_RULES).map(([k, r]) => `<div class="kv"><span>${r.label}</span><b>+${r.points} / ${r.per}</b></div>`).join("")}</div></div>
      <div class="card mt"><h3>Recent reward activity</h3>${this.table(["Date", "Farmer", "Activity", "Points"], recent)}</div>`;
  },

  v_equipment() {
    const rows = DB.all("equipment").map((e) => `<tr><td>${e.icon} <b>${UI.esc(e.name)}</b><div class="small muted">${UI.esc(e.brand)} · ${EQUIP_CATEGORIES[e.category]}</div></td>
      <td><s class="muted">${UI.money(e.original_price)}</s> ${UI.money(e.discounted_price)}</td><td>${e.max_points}</td><td>${e.stock}</td>
      <td>${e.is_active ? UI.badge("active") : UI.badge("inactive")} ${e.is_sample ? UI.sample() : ""}</td>
      <td class="actions"><button class="btn btn-outline btn-sm" data-edit-eq="${e.id}">Edit</button><button class="btn btn-ghost btn-sm" data-toggle-eq="${e.id}">${e.is_active ? "Hide" : "Show"}</button></td></tr>`);
    return this.title("Equipment products", "", `<button class="btn btn-primary btn-sm" id="add-eq">＋ Add product</button>`) + `<div class="card">${this.table(["Product", "Price", "Max points", "Stock", "Status", ""], rows)}</div>`;
  },
  eqForm(e = {}) {
    UI.modal(e.id ? "Edit equipment" : "Add equipment", `<form id="eq-form" class="form-grid">
      <label class="field full"><span class="req">Name</span><input name="name" value="${UI.esc(e.name || "")}" required></label>
      <label class="field"><span class="req">Category</span>${UI.select("category", EQUIP_CATEGORIES, e.category)}</label>
      <label class="field"><span class="req">Brand / company</span><input name="brand" value="${UI.esc(e.brand || "")}" required></label>
      <label class="field full"><span>Description</span><textarea name="description" rows="2">${UI.esc(e.description || "")}</textarea></label>
      <label class="field"><span class="req">Original price (₹)</span><input type="number" name="original_price" min="1" step="any" value="${e.original_price || ""}" required></label>
      <label class="field"><span class="req">Discounted price (₹)</span><input type="number" name="discounted_price" min="1" step="any" value="${e.discounted_price || ""}" required></label>
      <label class="field"><span>Offer text</span><input name="offer" value="${UI.esc(e.offer || "")}"></label>
      <label class="field"><span>Max reward points usable</span><input type="number" name="max_points" min="0" value="${e.max_points ?? 0}"></label>
      <label class="field"><span>Stock</span><input type="number" name="stock" min="0" value="${e.stock ?? 10}"></label>
      <label class="field"><span>Icon (emoji)</span><input name="icon" value="${UI.esc(e.icon || "🛠️")}" maxlength="4"></label>
      <label class="check full"><input type="checkbox" name="is_sample" ${e.id ? (e.is_sample ? "checked" : "") : "checked"}> Mark as sample product</label>
      <div class="form-actions full"><button class="btn btn-primary">Save</button></div></form>`,
      (m, close) => { m.querySelector("#eq-form").onsubmit = (ev) => { ev.preventDefault(); if (attempt(() => Svc.saveEquipment(Auth.current(), e.id, UI.formData(ev.target)), "Equipment saved")) close(); }; });
  },

  v_offers() {
    const rows = DB.all("company_offers").map((o) => `<tr><td><b>${UI.esc(o.title)}</b><div class="small muted">${UI.esc(o.company_name)}</div></td><td>${o.points_required}</td><td>${UI.date(o.valid_until)}</td>
      <td>${DB.where("vouchers", (v) => v.offer_id === o.id).length}</td><td>${o.is_active ? UI.badge("active") : UI.badge("inactive")} ${o.is_sample ? UI.sample() : ""}</td>
      <td class="actions"><button class="btn btn-ghost btn-sm" data-toggle-offer="${o.id}">${o.is_active ? "Deactivate" : "Activate"}</button></td></tr>`);
    return this.title("Company offers") + `<div class="grid g2" style="align-items:start"><div class="card">${this.table(["Offer", "Points", "Valid until", "Claimed", "Status", ""], rows)}</div>
      <form class="card stack" id="offer-form"><h3>Add company offer</h3>
        <label class="field"><span class="req">Company</span><input name="company_name" required></label>
        <label class="field"><span class="req">Title</span><input name="title" required></label>
        <label class="field"><span>Description</span><input name="description"></label>
        <label class="field"><span>Discount text</span><input name="discount_text" placeholder="e.g. ₹500 voucher"></label>
        <label class="field"><span>Points required</span><input type="number" name="points_required" min="0" value="100"></label>
        <label class="field"><span class="req">Valid until</span><input type="date" name="valid_until" required></label>
        <label class="check"><input type="checkbox" name="is_sample" checked> Mark as demo offer</label>
        <button class="btn btn-primary">Add offer</button></form></div>`;
  },

  v_wallet() {
    const rows = DB.all("wallet_transactions").slice().reverse().map((w) => `<tr><td>${w.reference}</td><td>${UI.dateTime(w.created_at)}</td><td>${UI.esc(Svc.userName(w.buyer_id))}</td>
      <td>${w.type}</td><td><b>${w.type === "payment" ? "−" : "+"}${UI.money(w.amount)}</b></td><td>${UI.money(w.balance_after)}</td><td>${UI.badge(w.status)}</td></tr>`);
    return this.title("Wallet transaction records", "All amounts are simulated demo money.") + `<div class="card">${this.table(["Reference", "Time", "Buyer", "Type", "Amount", "Balance after", "Status"], rows)}</div>`;
  },

  v_orders() {
    const rows = DB.all("orders").slice().reverse().map((o) => `<tr><td><b>${o.number}</b><div class="small muted">${UI.dateTime(o.created_at)}</div></td><td>${UI.esc(Svc.userName(o.user_id))}</td>
      <td>${o.items.map((i) => `${UI.esc(i.name)} × ${i.quantity}`).join("<br>")}</td><td>${UI.money(o.total)}${o.points_used ? `<div class="small muted">${o.points_used} pts used</div>` : ""}</td>
      <td>${o.status === "cancelled" ? UI.badge("cancelled") : UI.select("status", ["placed", "processing", "shipped", "delivered"], o.status, `data-order="${o.id}" aria-label="Order status"`)}</td></tr>`);
    return this.title("Equipment orders", "Update status to drive the customer's order tracker.") + `<div class="card">${this.table(["Order", "Customer", "Items", "Total", "Status"], rows)}</div>`;
  },

  v_complaints() {
    const list = DB.all("complaints").slice().reverse();
    return this.title("Complaints & reports") + (list.map((c) => `<div class="card mt"><div class="row-between"><div><b>${UI.esc(c.subject)}</b> <span class="small muted">· ${UI.esc(Svc.userName(c.user_id))} · ${UI.dateTime(c.created_at)}</span></div>${UI.badge(c.status)}</div>
      <p class="mt">${UI.esc(c.message)}</p>
      <form class="row" data-complaint="${c.id}"><input name="response" placeholder="Reply to the user" value="${UI.esc(c.admin_response || "")}" style="flex:1;min-width:200px">
        ${UI.select("status", { open: "Open", in_review: "In review", resolved: "Resolved" }, c.status)}<button class="btn btn-primary btn-sm">Save</button></form></div>`).join("") || UI.empty("📝", "No complaints."));
  },

  mount(root, ctx) {
    const a = ctx.user;
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => (el.onclick = () => fn(el)));
    on("[data-verify]", (b) => attempt(() => Svc.verifyBuyer(a, b.dataset.verify, b.dataset.val === "1"), "Buyer updated"));
    on("[data-active]", (b) => attempt(() => Svc.setUserActive(a, b.dataset.active, b.dataset.val === "1"), "User updated"));
    on("[data-withdraw]", async (b) => { if (await UI.confirm("Withdraw listing", "Withdraw this listing? All live bids will be rejected.", "Withdraw")) attempt(() => Svc.closeProduct(a, b.dataset.withdraw, "withdrawn"), "Listing withdrawn"); });
    on("[data-cancel-txn]", (b) => UI.modal("Cancel transaction", `<form id="ct" class="stack"><label class="field"><span class="req">Reason</span><input name="reason" required></label><div class="form-actions"><button class="btn btn-danger">Cancel transaction</button></div></form>`,
      (m, close) => { m.querySelector("#ct").onsubmit = (e) => { e.preventDefault(); if (attempt(() => Svc.cancelTransaction(a, b.dataset.cancelTxn, UI.formData(e.target).reason), "Transaction cancelled")) close(); }; }));
    on("#add-eq", () => this.eqForm());
    on("[data-edit-eq]", (b) => this.eqForm(DB.get("equipment", b.dataset.editEq)));
    on("[data-toggle-eq]", (b) => DB.tx(() => { const e = DB.get("equipment", b.dataset.toggleEq); e.is_active = !e.is_active; }));
    on("[data-toggle-offer]", (b) => DB.tx(() => { const o = DB.get("company_offers", b.dataset.toggleOffer); o.is_active = !o.is_active; }));
    on("#reset-demo", async () => {
      if (!(await UI.confirm("Reset demo data", "This deletes all accounts, listings, bids and orders created in this browser and restores the original sample data. Continue?", "Reset"))) return;
      DB.reset(); Auth.setSession(null); UI.toast("Demo data reset. Please log in again."); App.go("#/admin-login");
    });
    const adj = root.querySelector("#adjust-form");
    if (adj) adj.onsubmit = (e) => { e.preventDefault(); const f = UI.formData(adj); attempt(() => Svc.adjustPoints(a, f.farmer_id, f.delta, f.reason), "Points adjusted"); };
    const of = root.querySelector("#offer-form");
    if (of) of.onsubmit = (e) => { e.preventDefault(); if (attempt(() => Svc.saveOffer(a, UI.formData(of)), "Offer added")) of.reset(); };
    root.querySelectorAll("[data-order]").forEach((s) => (s.onchange = () => attempt(() => Svc.adminOrderStatus(a, s.dataset.order, s.value), "Order status updated")));
    root.querySelectorAll("[data-complaint]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const d = UI.formData(f); attempt(() => Svc.respondComplaint(a, f.dataset.complaint, d.status, d.response), "Complaint updated"); }));
  },
};
