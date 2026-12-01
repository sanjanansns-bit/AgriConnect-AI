/* Marketplace: browse, search and filter agricultural listings */
Pages.marketplace = {
  card(p) {
    const top = Svc.highest(p.id), n = Svc.liveBids(p.id).length, open = Svc.isOpen(p);
    return `<a class="card product-card photo-card" href="#/product/${p.id}">
      <div class="photo-wrap">${UI.thumb(p)}<span class="photo-tag">${open ? `<span class="badge badge-live"><span class="live-dot"></span>LIVE</span>` : UI.badge(p.status === "active" ? "ended" : p.status)}</span><span class="photo-icon">${UI.crop(p.crop_name).emoji}</span></div>
      <div class="row-between"><h3>${UI.esc(p.crop_name)}</h3><span class="small muted">${QUALITIES[p.quality].split(" ")[0]}</span></div>
      <div class="kv"><span>${UI.num(p.quantity)} ${p.unit} · ${QUALITIES[p.quality].split(" ")[0]}</span><span>${UI.esc(p.district)}</span></div>
      <div class="kv"><span>${top ? "Highest bid" : "Expected"}</span><b class="price-big">${UI.money(top ? top.amount : p.expected_price)}<span class="small muted">/${p.unit}</span></b></div>
      <div class="kv"><span>${n} bid${n === 1 ? "" : "s"}</span>${open ? `<span>⏱ <span data-countdown="${p.auction_end_at}">${UI.countdown(p.auction_end_at)}</span></span>` : "<span></span>"}</div>
    </a>`;
  },

  filtersHtml(q) {
    const crops = [...new Set(DB.all("products").map((p) => p.crop_name))].sort();
    const states = [...new Set(DB.all("products").map((p) => p.state))].sort();
    return `<form class="filters" id="filters">
      <input type="search" name="q" placeholder="🔍 Search crop or village (e.g. tomato)" value="${UI.esc(q.q || "")}" aria-label="Search">
      ${UI.select("crop", [{ value: "", label: "All crops" }, ...crops], q.crop, 'aria-label="Crop"')}
      ${UI.select("state", [{ value: "", label: "All locations" }, ...states], q.state, 'aria-label="Location"')}
      ${UI.select("quality", { "": "Any quality", ...QUALITIES }, q.quality, 'aria-label="Quality"')}
      <input type="number" name="max_price" min="0" step="any" placeholder="Max price / unit" value="${UI.esc(q.max_price || "")}" aria-label="Maximum price">
      ${UI.select("avail", { open: "Open for bids", all: "All listings", sold: "Sold / closed" }, q.avail || "open", 'aria-label="Availability"')}
      <input type="number" name="min_qty" min="0" step="any" placeholder="Min quantity" value="${UI.esc(q.min_qty || "")}" aria-label="Minimum quantity">
      <input type="number" name="min_price" min="0" step="any" placeholder="Min price / unit" value="${UI.esc(q.min_price || "")}" aria-label="Minimum price">
      ${UI.select("sort", { new: "Newest first", ending: "Ending soon", price_low: "Price: low to high", price_high: "Price: high to low", bids: "Most bids" }, q.sort || "new", 'aria-label="Sort"')}
      <button class="btn btn-ghost" type="reset" id="reset-filters">Clear</button>
    </form>`;
  },

  filter(q) {
    const s = (q.q || "").toLowerCase();
    const price = (p) => (Svc.highest(p.id)?.amount ?? p.expected_price);
    let rows = DB.all("products").filter((p) => {
      if (s && !`${p.crop_name} ${p.village} ${p.district} ${p.state} ${p.description}`.toLowerCase().includes(s)) return false;
      if (q.crop && p.crop_name !== q.crop) return false;
      if (q.state && p.state !== q.state) return false;
      if (q.quality && p.quality !== q.quality) return false;
      if (q.min_qty && p.quantity < Number(q.min_qty)) return false;
      if (q.min_price && price(p) < Number(q.min_price)) return false;
      if (q.max_price && price(p) > Number(q.max_price)) return false;
      const avail = q.avail || "open";
      if (avail === "open" && !Svc.isOpen(p)) return false;
      if (avail === "sold" && Svc.isOpen(p)) return false;
      return p.status !== "withdrawn" || avail === "all";
    });
    const sorters = {
      new: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      ending: (a, b) => new Date(a.auction_end_at) - new Date(b.auction_end_at),
      price_low: (a, b) => price(a) - price(b), price_high: (a, b) => price(b) - price(a),
      bids: (a, b) => Svc.liveBids(b.id).length - Svc.liveBids(a.id).length,
    };
    return rows.sort(sorters[q.sort || "new"]);
  },

  state: {},
  render(ctx) {
    const q = { ...this.state, ...ctx.query };
    const rows = this.filter(q);
    return `<div class="container" style="padding:26px 16px 40px">
      <div class="page-title"><div><span class="eyebrow">Live marketplace</span><h1>${t("nav_market")}</h1></div>
        ${ctx.user?.role === "farmer" ? `<a href="#/farmer/products?add=1" class="btn btn-primary">＋ ${t("add_product")}</a>` : !ctx.user ? `<a href="#/register?role=buyer" class="btn btn-gold">Register as buyer to bid</a>` : ""}</div>
      ${this.filtersHtml(q)}
      <p class="small muted" id="result-count">${rows.length} listing${rows.length === 1 ? "" : "s"} found</p>
      <div class="grid g4" id="results">${rows.map((p) => this.card(p)).join("") || UI.empty("🔍", "No listings match your filters.")}</div>
    </div>`;
  },
  mount(root, ctx) {
    const form = root.querySelector("#filters");
    const apply = () => {
      this.state = UI.formData(form);
      const rows = this.filter(this.state);
      root.querySelector("#results").innerHTML = rows.map((p) => this.card(p)).join("") || UI.empty("🔍", "No listings match your filters.");
      root.querySelector("#result-count").textContent = `${rows.length} listing${rows.length === 1 ? "" : "s"} found`;
    };
    form.addEventListener("input", apply);
    form.addEventListener("change", apply);
    form.onsubmit = (e) => { e.preventDefault(); apply(); };
    root.querySelector("#reset-filters").onclick = () => { setTimeout(() => { form.querySelector("[name=avail]").value = "open"; form.querySelector("[name=sort]").value = "new"; apply(); }); };
  },
  // Keep typed filters; refresh only results when other tabs add bids/listings
  live(root) {
    const form = root.querySelector("#filters");
    if (!form) return;
    const rows = this.filter(UI.formData(form));
    root.querySelector("#results").innerHTML = rows.map((p) => this.card(p)).join("") || UI.empty("🔍", "No listings match your filters.");
    root.querySelector("#result-count").textContent = `${rows.length} listing${rows.length === 1 ? "" : "s"} found`;
  },
};
