/* Buyer dashboard: browse, my bids, accepted bids, purchases, simulated wallet */
Pages.buyer = {
  roles: ["buyer"],
  tabs() {
    const u = Auth.current(), unread = u ? Svc.unread(u.id) : 0;
    return [["overview", "🏠", t("t_overview")], ["#/marketplace", "🔍", t("t_browse")], ["bids", "📈", t("t_mybids")], ["accepted", "✅", t("t_accepted")],
      ["purchases", "🧾", t("t_purchases")], ["wallet", "👛", t("t_wallet")], ["#/notifications", "🔔", `${t("notifications")}${unread ? ` (${unread})` : ""}`], ["#/orders", "📦", "Equipment orders"], ["settings", "⚙️", t("profile")]];
  },
  render(ctx) {
    const u = DB.get("users", ctx.user.id), tab = ctx.params.tab || "overview";
    const views = { overview: this.overview, bids: this.bids, accepted: this.acceptedTab, purchases: this.purchases, wallet: this.wallet, settings: () => `<div class="page-title"><h2>${t("profile")}</h2></div>${Pages.profile.form(u)}` };
    return dashLayout(u, "#/buyer", this.tabs(), tab, (views[tab] || views.overview).call(this, u, ctx));
  },

  overview(u) {
    const bids = DB.where("bids", (b) => b.buyer_id === u.id);
    const active = bids.filter((b) => b.status === "active");
    const leading = active.filter((b) => Svc.highest(b.product_id)?.id === b.id);
    const txns = DB.where("transactions", (t) => t.buyer_id === u.id);
    const spent = txns.filter((t) => t.status === "completed").reduce((s, t) => s + t.total_amount, 0);
    const fresh = DB.where("products", (p) => Svc.isOpen(p)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);
    const pending = txns.filter((t) => t.status === "pending_payment");
    return `<div class="page-title"><div><span class="eyebrow">Buyer dashboard</span><h1 style="font-size:1.9rem">Welcome, ${UI.esc(u.full_name)}</h1></div><a href="#/marketplace" class="btn btn-primary">${t("t_browse")}</a></div>
      ${!u.is_verified ? `<div class="hint hint-gold" style="margin-bottom:16px">Your buyer account is awaiting admin verification. You can still bid. Verified buyers show a ✔️ to farmers.</div>` : ""}
      ${pending.length ? `<div class="hint hint-gold" style="margin-bottom:16px">⚠️ ${pending.length} accepted purchase(s) waiting for payment. <a href="#/buyer/purchases">Pay now</a></div>` : ""}
      <div class="stats">
        ${UI.statCard("👛", UI.money(u.wallet_balance), "Wallet balance", "Simulated")}
        ${UI.statCard("📈", active.length, "Active bids")}
        ${UI.statCard("🏆", leading.length, "Bids leading")}
        ${UI.statCard("✅", bids.filter((b) => b.status === "accepted").length, "Accepted bids")}
        ${UI.statCard("🧾", UI.money(spent), "Total purchases")}
      </div>
      <div class="card"><div class="row-between"><h3>New on the marketplace</h3><a href="#/marketplace" class="small">View all</a></div><div class="grid g4 mt">${fresh.map((p) => Pages.marketplace.card(p)).join("") || UI.empty("🌱", "No open listings right now.")}</div></div>`;
  },

  bidRows(bids) {
    return bids.map((b) => {
      const p = DB.get("products", b.product_id), top = Svc.highest(p.id);
      const status = b.status === "active" ? (top?.id === b.id ? "leading" : "outbid") : b.status;
      return `<tr><td><a href="#/product/${p.id}"><b>${UI.esc(p.crop_name)}</b></a><div class="small muted">${UI.esc(Svc.userName(p.farmer_id))} · ${UI.esc(p.district)}</div></td>
        <td class="nowrap">${UI.money(b.amount)}/${p.unit}</td><td class="nowrap">${UI.num(b.quantity)} ${p.unit}</td>
        <td class="nowrap">${top ? UI.money(top.amount) : "—"}</td><td>${UI.badge(status)}</td>
        <td class="small nowrap">${Svc.isOpen(p) ? `⏱ <span data-countdown="${p.auction_end_at}">${UI.countdown(p.auction_end_at)}</span>` : UI.badge(p.status === "active" ? "ended" : p.status)}</td>
        <td><div class="actions">${b.status === "active" && Svc.isOpen(p) ? `<a class="btn btn-gold btn-sm" href="#/product/${p.id}">${status === "outbid" ? "Raise bid" : "View"}</a>${status !== "leading" ? `<button class="btn btn-ghost btn-sm" data-withdraw="${b.id}">Withdraw</button>` : ""}` : `<a class="btn btn-ghost btn-sm" href="#/product/${p.id}">View</a>`}</div></td></tr>`;
    }).join("");
  },
  bids(u, ctx) {
    const f = ctx.query.show || "active";
    let bids = DB.where("bids", (b) => b.buyer_id === u.id).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    if (f === "active") bids = bids.filter((b) => b.status === "active");
    return `<div class="page-title"><h2>${t("t_mybids")}</h2></div>
      <div class="tabs">${[["active", "Active bids"], ["all", "All bids"]].map(([k, l]) => `<a class="tab ${f === k ? "active" : ""}" href="#/buyer/bids?show=${k}">${l}</a>`).join("")}</div>
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Listing</th><th>My bid</th><th>Qty</th><th>Highest</th><th>Status</th><th>Time</th><th></th></tr></thead>
      <tbody>${this.bidRows(bids) || `<tr><td colspan="7">${UI.empty("📈", "No bids yet.", `<a class="btn btn-primary btn-sm" href="#/marketplace">Browse products</a>`)}</td></tr>`}</tbody></table></div></div>`;
  },
  acceptedTab(u) {
    const bids = DB.where("bids", (b) => b.buyer_id === u.id && b.status === "accepted").reverse();
    return `<div class="page-title"><h2>${t("t_accepted")}</h2></div><div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Listing</th><th>My bid</th><th>Qty</th><th>Highest</th><th>Status</th><th>Time</th><th></th></tr></thead>
      <tbody>${this.bidRows(bids) || `<tr><td colspan="7">${UI.empty("✅", "No accepted bids yet.")}</td></tr>`}</tbody></table></div></div>`;
  },

  purchases(u) {
    const txns = DB.where("transactions", (t) => t.buyer_id === u.id).reverse();
    return `<div class="page-title"><h2>${t("t_purchases")}</h2><span class="small muted">Wallet: <b>${UI.money(u.wallet_balance)}</b> (simulated)</span></div>
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Transaction</th><th>Crop</th><th>Farmer</th><th>Qty × Price</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
      ${txns.map((t) => `<tr><td class="small">${t.code}<div class="muted">${UI.dateTime(t.created_at)}</div></td><td>${UI.esc(t.crop_name)}</td><td>${UI.esc(Svc.userName(t.farmer_id))}</td><td class="nowrap">${UI.num(t.quantity)} ${t.unit} × ${UI.money(t.price_per_unit)}</td><td class="nowrap"><b>${UI.money(t.total_amount)}</b></td><td>${UI.badge(t.status)}</td>
        <td><div class="actions">${t.status === "pending_payment" ? `<button class="btn btn-gold btn-sm" data-pay="${t.id}">Pay from wallet</button>` : ""}<button class="btn btn-ghost btn-sm" data-receipt="${t.id}">Receipt</button></div></td></tr>`).join("") || `<tr><td colspan="7">${UI.empty("🧾", "No purchases yet.")}</td></tr>`}
      </tbody></table></div></div>`;
  },

  wallet(u) {
    const rows = DB.where("wallet_transactions", (w) => w.buyer_id === u.id).slice().reverse();
    const deposits = rows.filter((r) => r.type === "deposit" && r.status === "success").reduce((s, r) => s + r.amount, 0);
    const payments = rows.filter((r) => r.type === "payment" && r.status === "success").reduce((s, r) => s + r.amount, 0);
    const refunds = rows.filter((r) => r.type === "refund").reduce((s, r) => s + r.amount, 0);
    return `<div class="page-title"><h2>👛 Prepaid wallet</h2>${UI.sample("Simulated money, no real payments")}</div>
      ${u.wallet_balance < WALLET_LOW_BALANCE ? `<div class="hint hint-gold" style="margin-bottom:16px">⚠️ Low balance. Add test funds so accepted bids can be paid automatically.</div>` : ""}
      <div class="stats stats-4">
        ${UI.statCard("💳", UI.money(u.wallet_balance), "Current balance")}
        ${UI.statCard("⬇️", UI.money(deposits), "Test funds added")}
        ${UI.statCard("⬆️", UI.money(payments), "Paid to farmers")}
        ${UI.statCard("↩️", UI.money(refunds), "Refunds")}
      </div>
      <div class="grid g-side">
        <div class="card"><h3>Add test funds</h3>
          <p class="small muted">Demo payment screen: no real money, card or bank is used.</p>
          <div class="form-error" id="w-err"></div>
          <form id="fund-form" class="stack">
            <label class="field"><span class="req">Amount (₹)</span><input type="number" name="amount" min="1" max="${WALLET_MAX_TOPUP}" step="1" value="25000" required></label>
            <div class="chips">${[5000, 10000, 25000, 50000].map((a) => `<button type="button" class="chip" data-amt="${a}">${UI.money(a)}</button>`).join("")}</div>
            <label class="field"><span>Demo payment method</span>${UI.select("method", ["Demo UPI", "Demo debit card", "Demo net banking"], "Demo UPI")}</label>
            <label class="check"><input type="checkbox" name="fail"> Simulate a failed payment (for testing)</label>
            <button class="btn btn-primary btn-block" type="submit">Add test funds</button>
          </form>
        </div>
        <div class="card"><h3>Wallet transaction history</h3><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Balance</th><th>Status</th><th></th></tr></thead><tbody>
          ${rows.map((r) => `<tr><td class="small nowrap">${UI.dateTime(r.created_at)}</td><td>${r.type === "deposit" ? "⬇️ Deposit" : r.type === "payment" ? "⬆️ Payment" : "↩️ Refund"}<div class="small muted">${UI.esc(r.description)}</div></td><td class="nowrap" style="color:${r.type === "payment" ? "var(--danger)" : "var(--success)"}">${r.type === "payment" ? "−" : "+"}${UI.money(r.amount)}</td><td class="nowrap">${UI.money(r.balance_after)}</td><td>${UI.badge(r.status)}</td><td><button class="btn btn-ghost btn-sm" data-wreceipt="${r.id}">Receipt</button></td></tr>`).join("") || `<tr><td colspan="6">${UI.empty("👛", "No wallet activity yet.")}</td></tr>`}
        </tbody></table></div></div>
      </div>`;
  },

  receipt(t) {
    UI.modal("Transaction receipt", `<div class="receipt">
      <div class="row-between"><b>🌾 AgriConnect AI</b>${UI.badge(t.status)}</div>
      <p class="small muted">Digital receipt · simulated payment (demo)</p>
      ${[["Transaction ID", t.code], ["Date", UI.dateTime(t.completed_at || t.created_at)], ["Crop", t.crop_name], ["Farmer", Svc.userName(t.farmer_id)], ["Buyer", Svc.userName(t.buyer_id)], ["Quantity", `${UI.num(t.quantity)} ${t.unit}`], ["Price", `${UI.money(t.price_per_unit)}/${t.unit}`], ["Total", UI.money(t.total_amount)]].map(([k, v]) => `<div class="kv"><span>${k}</span><b>${UI.esc(v)}</b></div>`).join("")}
      ${t.cancel_reason ? `<p class="small mt">Cancellation reason: ${UI.esc(t.cancel_reason)}</p>` : ""}
      <p class="small muted mt mb0">No real money was transferred. Farmers are never charged any fee.</p></div>
      <div class="form-actions"><button class="btn btn-outline" onclick="window.print()">Print</button></div>`);
  },
  walletReceipt(r) {
    UI.modal(r.status === "success" ? "Payment confirmation" : "Payment failed", `<div class="receipt">
      <div style="text-align:center;font-size:2.6rem">${r.status === "success" ? "✅" : "❌"}</div>
      <h3 style="text-align:center">${r.status === "success" ? (r.type === "deposit" ? "Test funds added" : r.type === "refund" ? "Refund credited" : "Payment successful") : "Demo payment failed"}</h3>
      ${[["Reference", r.reference], ["Date", UI.dateTime(r.created_at)], ["Type", r.type], ["Method", r.method], ["Amount", UI.money(r.amount)], ["Balance after", UI.money(r.balance_after)], ["Status", r.status]].map(([k, v]) => `<div class="kv"><span>${k}</span><b>${UI.esc(v)}</b></div>`).join("")}
      <p class="small muted mt mb0">Simulated transaction for the hackathon demo. No real money was used.</p></div>`);
  },

  mount(root, ctx) {
    const u = ctx.user;
    const form = root.querySelector("#fund-form");
    if (form) {
      root.querySelectorAll("[data-amt]").forEach((c) => (c.onclick = () => { form.amount.value = c.dataset.amt; }));
      form.onsubmit = (e) => {
        e.preventDefault();
        const f = UI.formData(form);
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true; btn.textContent = "Processing demo payment…";
        setTimeout(() => {
          try {
            const row = Svc.addFunds(u, f.amount, f.method, form.fail.checked);
            this.walletReceipt(row);
            UI.toast(row.status === "success" ? `${UI.money(row.amount)} added (simulated).` : "Demo payment failed. No money was added.", row.status === "success" ? "ok" : "error");
          } catch (ex) { root.querySelector("#w-err").textContent = ex.message; btn.disabled = false; btn.textContent = "Add test funds"; }
        }, 900);
      };
    }
    root.querySelectorAll("[data-wreceipt]").forEach((b) => (b.onclick = () => this.walletReceipt(DB.get("wallet_transactions", b.dataset.wreceipt))));
    root.querySelectorAll("[data-receipt]").forEach((b) => (b.onclick = () => this.receipt(DB.get("transactions", b.dataset.receipt))));
    root.querySelectorAll("[data-pay]").forEach((b) => (b.onclick = async () => {
      const t = DB.get("transactions", b.dataset.pay);
      if (await UI.confirm("Pay from wallet?", `Pay <b>${UI.money(t.total_amount)}</b> for ${UI.esc(t.crop_name)} (${t.code}) from your demo wallet?`, "Pay now")) {
        if (attempt(() => Svc.payTransaction(u, t.id), "Payment successful (simulated).")) this.receipt(DB.get("transactions", t.id));
      }
    }));
    root.querySelectorAll("[data-withdraw]").forEach((b) => (b.onclick = async () => { if (await UI.confirm("Withdraw bid?", "You will not be able to bid on this listing again.", "Withdraw")) attempt(() => Svc.withdrawBid(u, b.dataset.withdraw), "Bid withdrawn."); }));
    if (root.querySelector("#profile-form")) Pages.profile.mount(root, ctx);
  },
};
