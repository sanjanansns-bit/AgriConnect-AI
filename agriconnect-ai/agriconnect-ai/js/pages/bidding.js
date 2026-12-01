/* Stock-market-style live bidding page for one listing.
   Buyers place / raise bids; the farmer sees bids live and accepts or rejects.
   Updates arrive instantly from other tabs via DB change events. */
Pages.bidding = {
  seen: new Set(),

  render(ctx) {
    const p = DB.get("products", ctx.params.id);
    if (!p) return `<div class="container section">${UI.empty("🔍", "Listing not found.", `<a class="btn btn-primary" href="#/marketplace">Back to marketplace</a>`)}</div>`;
    const u = ctx.user;
    const farmer = DB.get("users", p.farmer_id);
    const isOwner = u && u.id === p.farmer_id;
    this.seen = new Set(Svc.productBids(p.id).map((b) => b.id + ":" + b.amount + ":" + b.status));
    return `<div class="container"><div class="bid-layout">
      <div class="stack">
        <a href="#/marketplace" class="btn btn-ghost btn-sm">← ${t("nav_market")}</a>
        <div class="card">
          ${UI.thumb(p, "lg")}
          <div class="row-between mt"><h1 style="font-size:1.8rem;margin:0">${UI.crop(p.crop_name).emoji} ${UI.esc(p.crop_name)}</h1><span id="status-badge">${this.statusBadge(p)}</span></div>
          <p class="muted">${QUALITIES[p.quality]} · ${CATEGORIES[p.category] || p.category}</p>
          <div class="stack" style="gap:6px">
            <div class="kv"><span>Available quantity</span><b>${UI.num(p.quantity)} ${p.unit}</b></div>
            <div class="kv"><span>Expected price</span><b>${UI.money(p.expected_price)}/${p.unit}</b></div>
            <div class="kv"><span>Minimum acceptable price</span><b>${UI.money(p.min_price)}/${p.unit}</b></div>
            <div class="kv"><span>Harvest date</span><b>${UI.date(p.harvest_date)}</b></div>
            <div class="kv"><span>Location</span><b>${UI.esc(p.village)}, ${UI.esc(p.district)}, ${UI.esc(p.state)}</b></div>
            <div class="kv"><span>Farmer</span><b>${UI.esc(farmer?.full_name || "—")}</b></div>
            <div class="kv"><span>Listed</span><b>${UI.dateTime(p.created_at)}</b></div>
            <div class="kv"><span>Auction ends</span><b>${UI.dateTime(p.auction_end_at)}</b></div>
          </div>
          ${p.description ? `<p class="mt mb0">${UI.esc(p.description)}</p>` : ""}
        </div>
        ${this.marketHint(p)}
      </div>

      <div class="stack">
        <div class="card">
          <div class="row-between" style="margin-bottom:12px"><h2 style="margin:0;font-size:1.4rem"><span class="live-dot"></span>Live bidding</h2><span class="small muted" id="last-update">Updated ${UI.time(new Date().toISOString())}</span></div>
          <div id="live-area">${this.liveArea(p, u)}</div>
        </div>
        <div id="action-area">${this.actionArea(p, u, isOwner)}</div>
        <div class="grid g2">
          <div class="card"><h3>Bid history</h3><div id="history-area">${this.history(p)}</div></div>
          <div class="card"><h3>Live activity</h3><div id="feed-area" class="feed">${this.feed(p)}</div></div>
        </div>
      </div>
    </div></div>`;
  },

  statusBadge(p) {
    if (Svc.isOpen(p)) return `<span class="badge badge-ok"><span class="live-dot"></span>Open for bids</span>`;
    return UI.badge(p.status === "active" ? "ended" : p.status);
  },

  liveArea(p, u) {
    const bids = Svc.productBids(p.id);
    const live = bids.filter((b) => b.status === "active");
    const top = live[0];
    const buyers = new Set(bids.filter((b) => b.status !== "withdrawn").map((b) => b.buyer_id)).size;
    const txn = DB.all("transactions").find((t) => t.product_id === p.id);
    const rows = bids.filter((b) => b.status !== "withdrawn").map((b) => {
      const isTop = top && b.id === top.id;
      const key = b.id + ":" + b.amount + ":" + b.status;
      const fresh = !this.seen.has(key);
      const mine = u && b.buyer_id === u.id;
      const status = isTop ? "leading" : b.status === "active" ? "active" : b.status;
      return `<tr class="${isTop || b.status === "accepted" ? "lead-row" : ""} ${fresh ? "flash" : ""}">
        <td><b>${UI.esc(Svc.userName(b.buyer_id))}</b>${mine ? ' <span class="badge badge-wait">You</span>' : ""}<div class="small muted">${UI.esc(BUYER_CATEGORIES[DB.get("users", b.buyer_id)?.buyer_category] || "")}</div></td>
        <td class="nowrap"><b>${UI.money(b.amount)}</b>/${p.unit}${isTop ? ' <span style="color:var(--green-500)">▲</span>' : ""}</td>
        <td class="nowrap">${UI.num(b.quantity)} ${p.unit}<div class="small muted">${UI.money(b.amount * b.quantity)}</div></td>
        <td class="small">${UI.esc(b.delivery || "—")}</td>
        <td class="small nowrap">${UI.time(b.updated_at || b.created_at)}</td>
        <td>${UI.badge(status)}</td>
        ${u && u.id === p.farmer_id && p.status === "active" ? `<td><div class="actions">${b.status === "active" ? `<button class="btn btn-primary btn-sm" data-accept="${b.id}">${t("accept")}</button><button class="btn btn-danger btn-sm" data-reject="${b.id}">${t("reject")}</button>` : ""}</div></td>` : ""}
      </tr>`;
    }).join("");
    return `
      <div class="ticker">
        <div><b>${top ? UI.money(top.amount) : "—"}</b><span>${t("highest_bid")} /${p.unit}</span></div>
        <div><b>${buyers}</b><span>${t("buyers_bidding")}</span></div>
        <div><b ${Svc.isOpen(p) ? `data-countdown="${p.auction_end_at}"` : ""}>${Svc.isOpen(p) ? UI.countdown(p.auction_end_at) : p.status === "sold" ? "Sold" : "Ended"}</b><span>${t("time_left")}</span></div>
      </div>
      ${txn ? `<div class="hint" style="margin-bottom:12px">✅ Sold to <b>${UI.esc(Svc.userName(txn.buyer_id))}</b> at ${UI.money(txn.price_per_unit)}/${p.unit} · ${UI.num(txn.quantity)} ${p.unit} · total <b>${UI.money(txn.total_amount)}</b> · ${UI.badge(txn.status)} <span class="small muted">${txn.code}</span></div>` : ""}
      <div class="table-wrap"><table class="table"><thead><tr><th>Buyer</th><th>Bid amount</th><th>Qty requested</th><th>Delivery</th><th>Bid time</th><th>Status</th>${u && u.id === p.farmer_id && p.status === "active" ? "<th>Action</th>" : ""}</tr></thead>
      <tbody>${rows || `<tr><td colspan="7">${UI.empty("💬", "No bids yet. Bids appear here instantly.")}</td></tr>`}</tbody></table></div>`;
  },

  actionArea(p, u, isOwner) {
    const open = Svc.isOpen(p);
    if (!u) return `<div class="card"><h3>Want to bid?</h3><p class="muted">Log in or register as a buyer to place a bid.</p><div class="row"><a class="btn btn-primary" href="#/login">Log in</a><a class="btn btn-gold" href="#/register?role=buyer">Register as buyer</a></div></div>`;
    if (isOwner) {
      if (p.status !== "active") return "";
      const live = Svc.liveBids(p.id);
      return `<div class="card"><h3>Your listing</h3>
        <p class="muted small">${open ? "Bids update live. Compare offers in the table and accept the most suitable one. Accepting closes the listing and creates the transaction." : "Bidding time has ended. You can still accept one of the bids below, or close the listing."}</p>
        ${live.length ? `<div class="hint">💡 Best offer: <b>${UI.esc(Svc.userName(live[0].buyer_id))}</b>, ${UI.money(live[0].amount)}/${p.unit} for ${UI.num(live[0].quantity)} ${p.unit} = <b>${UI.money(live[0].amount * live[0].quantity)}</b> (${Math.round(((live[0].amount - p.min_price) / p.min_price) * 100)}% above your minimum).</div>` : ""}
        <div class="row mt"><button class="btn btn-outline btn-sm" id="close-listing">Close listing without selling</button><a class="btn btn-ghost btn-sm" href="#/farmer/products">Edit in My Products</a></div></div>`;
    }
    if (u.role !== "buyer") return "";
    if (!open) return `<div class="card"><p class="mb0 muted">Bidding is closed for this listing.</p></div>`;
    const top = Svc.highest(p.id);
    const mine = DB.all("bids").find((b) => b.product_id === p.id && b.buyer_id === u.id);
    if (mine && mine.status !== "active") return `<div class="card"><p class="mb0">Your bid on this listing was <b>${mine.status}</b>.</p></div>`;
    const minNext = top ? Math.round((top.amount + (p.unit === "kg" ? 0.25 : p.unit === "quintal" ? 10 : 100)) * 100) / 100 : p.min_price;
    const wallet = DB.get("users", u.id).wallet_balance;
    return `<div class="card"><h3>${mine ? "Increase your bid" : t("place_bid")}</h3>
      ${mine ? `<p class="small">Your current bid: <b>${UI.money(mine.amount)}/${p.unit}</b> ${top && top.id === mine.id ? '<span class="badge badge-gold">Leading</span>' : '<span class="badge badge-error">Outbid</span>'}</p>` : ""}
      <div class="form-error" id="bid-err"></div>
      <form id="bid-form" class="form-grid">
        <label class="field"><span class="req">Bid amount (₹ per ${p.unit})</span><input type="number" name="amount" step="0.01" min="${p.min_price}" value="${minNext}" required><small id="min-hint">Must be above ${top ? UI.money(top.amount) : "the minimum " + UI.money(p.min_price)}</small></label>
        <label class="field"><span class="req">Quantity (${p.unit})</span><input type="number" name="quantity" step="any" min="0.01" max="${p.quantity}" value="${mine ? mine.quantity : p.quantity}" required><small>Max ${UI.num(p.quantity)} ${p.unit}</small></label>
        <label class="field full"><span>Delivery requirements</span><input type="text" name="delivery" value="${UI.esc(mine?.delivery || "")}" placeholder="e.g. Pickup from farm / deliver to Bengaluru by Friday"></label>
        <div class="full row-between"><span class="small muted" id="total-line"></span><button class="btn btn-gold btn-lg" type="submit">${mine ? "Raise bid" : t("place_bid")}</button></div>
      </form>
      <p class="small muted mt mb0">Demo wallet balance: <b>${UI.money(wallet)}</b>. Funds are only used if the farmer accepts your bid. <a href="#/buyer/wallet">Add test funds</a></p>
    </div>`;
  },

  history(p) {
    const rows = DB.where("bid_history", (h) => h.product_id === p.id).slice().reverse().slice(0, 30);
    if (!rows.length) return `<p class="muted small mb0">No activity yet.</p>`;
    return `<ul class="timeline">${rows.map((h) => `<li><span><b>${UI.esc(Svc.userName(h.buyer_id))}</b> ${h.action} · ${UI.money(h.amount)}/${p.unit} × ${UI.num(h.quantity)} <span class="muted">· ${UI.dateTime(h.created_at)}</span></span></li>`).join("")}</ul>`;
  },

  feed(p) {
    const icons = { placed: "🟢", increased: "⬆️", accepted: "✅", rejected: "❌", withdrawn: "↩️" };
    const rows = DB.where("bid_history", (h) => h.product_id === p.id).slice().reverse().slice(0, 15);
    if (!rows.length) return `<p class="muted small mb0">Waiting for buyers…</p>`;
    return rows.map((h) => `<div class="feed-item"><span>${icons[h.action] || "•"}</span><span style="flex:1">${UI.esc(Svc.userName(h.buyer_id))} ${h.action === "placed" ? "placed a bid of" : h.action === "increased" ? "raised bid to" : h.action === "accepted" ? "won at" : h.action + " at"} <b>${UI.money(h.amount)}</b></span><time>${UI.ago(h.created_at)}</time></div>`).join("");
  },

  marketHint(p) {
    if (!CROP_BASE[p.crop_name]) return "";
    const avgQ = Market.avgLatest(p.crop_name, { state: p.state }) || Market.avgLatest(p.crop_name);
    const perUnit = Market.perUnitFromQuintal(avgQ, p.unit);
    return `<div class="card card-flat" style="background:var(--green-50)"><div class="row-between"><b>📊 Market reference</b>${UI.sample("Sample data")}</div>
      <p class="mb0 small mt">Average ${UI.esc(p.crop_name)} price${Market.avgLatest(p.crop_name, { state: p.state }) ? " in " + UI.esc(p.state) : ""}: <b>${UI.money(perUnit)}/${p.unit}</b> (${UI.money(avgQ)}/quintal). Not a live price. <a href="#/market?crop=${encodeURIComponent(p.crop_name)}">See trends</a></p></div>`;
  },

  mount(root, ctx) {
    const p = DB.get("products", ctx.params.id);
    if (!p) return;
    this.bindLive(root, ctx);
    this.bindAction(root, ctx);
  },

  bindLive(root, ctx) {
    const p = DB.get("products", ctx.params.id);
    root.querySelectorAll("[data-accept]").forEach((b) => (b.onclick = async () => {
      const bid = DB.get("bids", b.dataset.accept);
      const total = bid.amount * bid.quantity;
      const ok = await UI.confirm("Accept this bid?", `Accept <b>${UI.esc(Svc.userName(bid.buyer_id))}</b>'s bid of <b>${UI.money(bid.amount)}/${p.unit}</b> for ${UI.num(bid.quantity)} ${p.unit} (total <b>${UI.money(total)}</b>)?<br><br>The listing will close and all other bids will be rejected.`, "Accept bid");
      if (!ok) return;
      const txn = attempt(() => Svc.acceptBid(ctx.user, bid.id));
      if (txn) { UI.toast(txn.status === "completed" ? `Sold! Transaction ${txn.code} completed. +${REWARD_RULES.transaction_completed.points} points.` : `Bid accepted. Waiting for the buyer's payment (${txn.code}).`); App.render(false); }
    }));
    root.querySelectorAll("[data-reject]").forEach((b) => (b.onclick = async () => {
      if (await UI.confirm("Reject this bid?", "The buyer will be notified.", "Reject")) attempt(() => Svc.rejectBid(ctx.user, b.dataset.reject), "Bid rejected.");
    }));
  },

  bindAction(root, ctx) {
    const p = DB.get("products", ctx.params.id);
    const close = root.querySelector("#close-listing");
    if (close) close.onclick = async () => { if (await UI.confirm("Close listing?", "All active bids will be rejected and buyers notified.", "Close listing")) attempt(() => Svc.closeProduct(ctx.user, p.id), "Listing closed."); };
    const form = root.querySelector("#bid-form");
    if (!form) return;
    const totalLine = root.querySelector("#total-line");
    const upd = () => { const f = UI.formData(form); totalLine.textContent = f.amount && f.quantity ? `Total if accepted: ${UI.money(Number(f.amount) * Number(f.quantity))}` : ""; };
    form.addEventListener("input", upd); upd();
    form.onsubmit = (e) => {
      e.preventDefault();
      const err = root.querySelector("#bid-err");
      try {
        Svc.placeBid(ctx.user, p.id, UI.formData(form));
        err.textContent = "";
        UI.toast("Bid placed! You are now the highest bidder.");
        root.querySelector("#action-area").innerHTML = this.actionArea(DB.get("products", p.id), Auth.current(), false);
        this.bindAction(root, ctx);
      } catch (ex) { err.textContent = ex.message; }
    };
  },

  // Called on every data change: refresh live parts without touching the bid form
  live(root, ctx) {
    const p = DB.get("products", ctx.params.id);
    if (!p || !root.querySelector("#live-area")) return;
    const u = Auth.current();
    root.querySelector("#live-area").innerHTML = this.liveArea(p, u);
    this.seen = new Set(Svc.productBids(p.id).map((b) => b.id + ":" + b.amount + ":" + b.status));
    root.querySelector("#status-badge").innerHTML = this.statusBadge(p);
    root.querySelector("#history-area").innerHTML = this.history(p);
    root.querySelector("#feed-area").innerHTML = this.feed(p);
    root.querySelector("#last-update").textContent = "Updated " + UI.time(new Date().toISOString());
    // Update the min-bid hint for buyers, or redraw the action card if the form isn't being used
    const form = root.querySelector("#bid-form");
    const typing = form && form.contains(document.activeElement);
    if (!typing) { root.querySelector("#action-area").innerHTML = this.actionArea(p, u, u && u.id === p.farmer_id); this.bindAction(root, { ...ctx, user: u }); }
    else { const top = Svc.highest(p.id); const hint = root.querySelector("#min-hint"); if (hint && top) hint.innerHTML = `<b style="color:var(--danger)">New highest bid: ${UI.money(top.amount)}</b>, bid above it`; }
    this.bindLive(root, { ...ctx, user: u });
  },
};
