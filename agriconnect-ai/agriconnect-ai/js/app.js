/* =========================================================
   app.js — starts the app, draws the navbar/footer and shows the
   right page for the address after "#" (hash routing works when the
   file is opened directly, without a web server).
   ========================================================= */
const ROUTES = [
  ["", "landing"], ["about", "landing"], ["how-it-works", "landing"],
  ["login", "login"], ["register", "register"], ["admin-login", "adminLogin"],
  ["marketplace", "marketplace"], ["product/:id", "bidding"],
  ["assistant", "assistant"], ["market", "marketIntel"],
  ["equipment", "equipment"], ["cart", "cart"], ["orders", "orders"],
  ["farmer/:tab", "farmer"], ["farmer", "farmer"],
  ["buyer/:tab", "buyer"], ["buyer", "buyer"],
  ["admin/:tab", "admin"], ["admin", "admin"],
  ["notifications", "notifications"], ["profile", "profile"], ["support", "support"], ["privacy", "privacy"],
];

const App = {
  current: null, ctx: null, pending: false, lastEnded: new Set(),

  start() {
    I18N.init();
    DB.init();
    DB.onChange((info) => this.onData(info));
    window.addEventListener("hashchange", () => this.render(true));
    document.addEventListener("focusout", () => setTimeout(() => this.flushPending(), 50));
    setInterval(() => this.tick(), 1000);
    this.render(true);
  },

  parse() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, qs] = raw.split("?");
    const query = Object.fromEntries(new URLSearchParams(qs || ""));
    const segs = path.split("/").filter(Boolean);
    for (const [pattern, page] of ROUTES) {
      const ps = pattern.split("/").filter(Boolean);
      if (ps.length !== segs.length) continue;
      const params = {};
      if (ps.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = decodeURIComponent(segs[i])), true) : p === segs[i]))) return { page, params, query, path };
    }
    return { page: "notFound", params: {}, query, path };
  },

  render(navigated = false) {
    const route = this.parse();
    const page = Pages[route.page] || Pages.notFound;
    const user = Auth.current();
    if (page.roles) {
      const ok = Auth.require(page.roles);
      if (!ok) return;
    }
    this.current = page;
    this.ctx = { ...route, user };
    this.nav();
    this.footer();
    const app = document.getElementById("app");
    const scroll = window.scrollY;
    try {
      app.innerHTML = `<div class="${navigated ? "fade-in" : ""}">${page.render(this.ctx)}</div>`;
      page.mount && page.mount(app, this.ctx);
    } catch (err) {
      console.error(err);
      app.innerHTML = `<div class="container section"><div class="card"><h2>Something went wrong</h2><p class="muted">${UI.esc(err.message)}</p><a class="btn btn-primary" href="#/">Go home</a></div></div>`;
    }
    if (navigated) {
      const anchor = { about: "why", "how-it-works": "how" }[route.path];
      if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView(), 30);
      else window.scrollTo(0, 0);
      document.getElementById("nav-menu")?.classList.remove("open");
    } else window.scrollTo(0, scroll);
    this.pending = false;
  },

  // Called whenever data changes (in this tab or another tab)
  onData() {
    this.nav();
    if (!this.current) return;
    if (this.current.live) { try { this.current.live(document.getElementById("app"), { ...this.ctx, user: Auth.current() }); } catch (e) { console.error(e); } return; }
    if (this.isBusy()) { this.pending = true; return; }
    this.render(false);
  },
  isBusy() {
    const a = document.activeElement;
    const typing = a && document.getElementById("app").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== "checkbox";
    return typing || !!document.querySelector("#modal-root .modal");
  },
  flushPending() { if (this.pending && !this.isBusy()) this.render(false); },

  tick() {
    document.querySelectorAll("[data-countdown]").forEach((el) => {
      const txt = UI.countdown(el.dataset.countdown);
      el.textContent = txt;
      if (txt === "Ended" && !this.lastEnded.has(el.dataset.countdown)) { this.lastEnded.add(el.dataset.countdown); setTimeout(() => this.onData(), 50); }
    });
  },

  nav() {
    const user = Auth.current();
    const path = this.parse().path.split("/")[0];
    const link = (href, label) => `<li><a href="${href}" class="${href === "#/" + path || (href === "#/" && path === "") ? "active" : ""}">${label}</a></li>`;
    let links = "", actions = "";
    if (!user) {
      links = link("#/", t("nav_home")) + link("#/about", t("nav_about")) + link("#/marketplace", t("nav_market")) + link("#/how-it-works", t("nav_how")) + link("#/assistant", t("nav_ai")) + link("#/market", t("nav_prices")) + link("#/equipment", t("nav_equipment"));
      actions = `<a href="#/login" class="btn btn-outline btn-sm">${t("login")}</a><a href="#/register" class="btn btn-primary btn-sm">${t("register")}</a>`;
    } else {
      const home = Auth.home(user);
      links = link(home, t("nav_dashboard"));
      if (user.role !== "admin") links += link("#/marketplace", t("nav_market")) + link("#/assistant", t("nav_ai")) + link("#/market", t("nav_prices")) + link("#/equipment", t("nav_equipment"));
      const unread = Svc.unread(user.id);
      const cartCount = DB.where("cart", (c) => c.user_id === user.id).reduce((s, c) => s + c.quantity, 0);
      actions = `${user.role !== "admin" ? `<a href="#/cart" class="bell" title="Cart" aria-label="Cart">🛒${cartCount ? `<span class="count">${cartCount}</span>` : ""}</a>` : ""}
        <a href="#/notifications" class="bell" title="${t("notifications")}" aria-label="${t("notifications")} (${unread} unread)">🔔${unread ? `<span class="count">${unread > 99 ? "99+" : unread}</span>` : ""}</a>
        <a href="#/profile" class="user-chip" title="${t("profile")}"><span class="avatar">${UI.esc(user.full_name.trim()[0] || "?").toUpperCase()}</span><span class="name">${UI.esc(user.full_name.split(" ")[0])}</span></a>
        <button class="btn btn-ghost btn-sm" id="logout-btn">${t("logout")}</button>`;
    }
    document.getElementById("nav").innerHTML = `<div class="container nav-inner">
      <a href="#/" class="brand"><span class="brand-mark" aria-hidden="true">🌾</span>AgriConnect <span class="ai">AI</span></a>
      <button class="menu-toggle" id="menu-toggle" aria-label="Menu" aria-expanded="false">☰</button>
      <nav class="nav-menu" id="nav-menu" aria-label="Main"><ul class="nav-links">${links}</ul><div class="nav-actions">${I18N.selectHtml("nav-lang")}${actions}</div></nav>
    </div>`;
    const menu = document.getElementById("nav-menu"), tog = document.getElementById("menu-toggle");
    tog.onclick = () => { const o = menu.classList.toggle("open"); tog.setAttribute("aria-expanded", o); tog.textContent = o ? "✕" : "☰"; };
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.classList.remove("open")));
    document.getElementById("nav-lang").onchange = (e) => { I18N.set(e.target.value); this.render(false); };
    const lo = document.getElementById("logout-btn");
    if (lo) lo.onclick = () => { Auth.logout(); UI.toast("You have been logged out."); location.hash = "#/"; this.render(true); };
  },

  footer() {
    document.getElementById("footer").innerHTML = `<div class="container"><div class="foot-grid">
      <div><h4>🌾 AgriConnect AI</h4><p>Empowering farmers to sell directly to buyers through transparent, competitive bidding. Farmer registration is always free.</p></div>
      <div><h4>Platform</h4><ul><li><a href="#/about">About</a></li><li><a href="#/marketplace">Marketplace</a></li><li><a href="#/how-it-works">How It Works</a></li><li><a href="#/market">Market Prices</a></li></ul></div>
      <div><h4>Support</h4><ul><li><a href="#/support">Contact & complaints</a></li><li><a href="#/assistant">Ask AgriBot</a></li><li><a href="#/admin-login">Admin login</a></li></ul></div>
      <div><h4>Legal</h4><ul><li><a href="#/privacy">Privacy</a></li><li><a href="#/privacy">Terms of use</a></li></ul></div>
    </div><div class="foot-bottom">© ${new Date().getFullYear()} AgriConnect AI · Hackathon prototype · Wallet payments are simulated and no real money is used · Market prices are sample data.</div></div>`;
  },

  go(hash) { if (location.hash === hash) this.render(true); else location.hash = hash; },
};

Pages.notFound = { render: () => `<div class="container section"><h1>Page not found</h1><p class="muted">This page does not exist.</p><a class="btn btn-primary" href="#/">Go home</a></div>` };

// Run an action, show errors as a toast. Returns true on success.
function attempt(fn, successMsg) {
  try {
    const r = fn();
    if (successMsg) UI.toast(successMsg);
    return r === undefined ? true : r;
  } catch (err) {
    UI.toast(err.message, "error");
    return false;
  }
}

document.addEventListener("DOMContentLoaded", () => App.start());
