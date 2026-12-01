/* Notifications centre and support / complaints page (all roles) */

Pages.notifications = {
  roles: ["farmer", "buyer", "admin"],
  render(ctx) {
    const filter = ctx.query.f || "all";
    let list = DB.where("notifications", (n) => n.user_id === ctx.user.id).slice().reverse();
    const unread = list.filter((n) => !n.is_read).length;
    if (filter === "unread") list = list.filter((n) => !n.is_read);
    const icon = (type) => ({ bid_new: "💰", bid_higher: "📈", bid_outbid: "⚠️", bid_accepted: "🎉", bid_rejected: "✖️", txn_completed: "✅", txn_pending: "⏳", txn_cancelled: "↩️", payment_due: "💳",
      reward: "🎁", product_new: "🌾", wallet_funded: "👛", wallet_low: "🔻", wallet_failed: "❌", refund: "↩️", order_status: "📦", welcome: "👋", complaint: "📝", verified: "✔️" }[type] || "🔔");
    return `<div class="container section" style="max-width:820px">
      <div class="page-title"><div><span class="eyebrow">Notification history</span><h1 style="font-size:2rem">${t("notifications")}</h1><p class="muted mt0">${unread} unread</p></div>
        <div class="row"><a class="btn btn-ghost btn-sm" href="${Auth.home(ctx.user)}">← Dashboard</a><button class="btn btn-outline btn-sm" id="read-all" ${unread ? "" : "disabled"}>Mark all as read</button></div></div>
      <div class="tabs"><a class="tab ${filter === "all" ? "active" : ""}" href="#/notifications">All</a><a class="tab ${filter === "unread" ? "active" : ""}" href="#/notifications?f=unread">Unread (${unread})</a></div>
      <div class="card">${list.map((n) => `<div class="list-item" style="${n.is_read ? "" : "background:var(--green-50);margin:0 -12px;padding:12px"}">
          <div style="font-size:1.4rem">${icon(n.type)}</div>
          <div class="grow"><div class="title">${UI.esc(n.title)} ${n.is_read ? "" : '<span class="badge badge-ok">New</span>'}</div><div class="small">${UI.esc(n.message)}</div><div class="small muted">${UI.ago(n.created_at)}</div></div>
          ${n.link ? `<button class="btn btn-ghost btn-sm" data-open="${n.id}">Open</button>` : n.is_read ? "" : `<button class="btn btn-ghost btn-sm" data-read="${n.id}">Mark read</button>`}
        </div>`).join("") || UI.empty("🔔", "No notifications here.")}</div>
    </div>`;
  },
  mount(root, ctx) {
    const u = ctx.user;
    root.querySelector("#read-all").onclick = () => { Svc.markAllRead(u); UI.toast("All notifications marked as read."); };
    root.querySelectorAll("[data-read]").forEach((b) => (b.onclick = () => Svc.markRead(u, b.dataset.read)));
    root.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => {
      const n = DB.get("notifications", b.dataset.open);
      Svc.markRead(u, n.id);
      App.go(n.link);
    }));
  },
};

Pages.support = {
  render(ctx) {
    const u = ctx.user;
    const mine = u ? DB.where("complaints", (c) => c.user_id === u.id).reverse() : [];
    return `<div class="container section" style="max-width:860px">
      <span class="eyebrow">Support</span><h1 style="font-size:2rem">Contact &amp; complaints</h1>
      <p class="muted">Report a problem with a listing, bid, payment or order. The admin team reviews every complaint.</p>
      <div class="grid g2" style="align-items:start">
        <div class="card">${u ? `<form id="complaint-form" class="stack">
            <label class="field"><span class="req">Subject</span><input name="subject" maxlength="120" required></label>
            <label class="field"><span class="req">Describe the issue</span><textarea name="message" rows="5" required></textarea></label>
            <button class="btn btn-primary">Submit complaint</button></form>`
          : `<p>Please <a href="#/login">log in</a> to submit a complaint and track its status.</p>`}</div>
        <div class="card"><h3>Other ways to get help</h3>
          <div class="list-item"><div>🤖</div><div class="grow"><div class="title">Ask AgriBot</div><div class="small muted">Instant answers about listing, bidding and rewards.</div></div><a class="btn btn-ghost btn-sm" href="#/assistant">Open</a></div>
          <div class="list-item"><div>✉️</div><div class="grow"><div class="title">Email</div><div class="small muted">support@agriconnect.example (demo address)</div></div></div>
        </div>
      </div>
      ${mine.length ? `<div class="card mt"><h3>My complaints</h3>${mine.map((c) => `<div class="list-item"><div class="grow"><div class="title">${UI.esc(c.subject)} ${UI.badge(c.status)}</div><div class="small">${UI.esc(c.message)}</div>
        ${c.admin_response ? `<div class="hint small mt">Admin reply: ${UI.esc(c.admin_response)}</div>` : ""}<div class="small muted">${UI.dateTime(c.created_at)}</div></div></div>`).join("")}</div>` : ""}
    </div>`;
  },
  mount(root, ctx) {
    const f = root.querySelector("#complaint-form");
    if (f) f.onsubmit = (e) => { e.preventDefault(); if (attempt(() => Svc.submitComplaint(ctx.user, UI.formData(f)), "Complaint submitted. The admin will respond soon.")) App.render(false); };
  },
};
