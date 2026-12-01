/* AI-based market intelligence dashboard (sample dataset + regression estimate) */
Pages.marketIntel = {
  sel: null,
  render(ctx) {
    const u = ctx.user;
    if (!this.sel) this.sel = { crop: "Tomato", state: "", district: "", market: "", qty: 10, unit: "quintal" };
    if (ctx.query.crop && CROP_BASE[ctx.query.crop]) this.sel.crop = ctx.query.crop;
    const s = this.sel;
    const filter = { state: s.state, district: s.district, market: s.market };
    let markets = Market.marketsFor({ crop: s.crop, ...filter });
    const noMatch = !markets.length;
    if (noMatch) markets = Market.marketsFor({ crop: s.crop });
    const f = noMatch ? {} : filter;
    const series = Market.averageSeries(s.crop, f, 90);
    const fc = Market.forecast(series, 14);
    const latest = series[series.length - 1];
    const change7 = Market.changePct(series, 7), change30 = Market.changePct(series, 30);
    const cropBars = Object.keys(CROP_BASE).filter((c) => c !== "Sugarcane").map((c) => ({ label: c, value: Market.avgLatest(c) || 0, color: c === s.crop ? Charts.palette[1] : undefined }));
    const marketBars = Market.marketsFor({ crop: s.crop, state: s.state }).map((m) => ({ label: m.market.replace(/ (APMC|Mandi|Market Yard|Market)$/, ""), value: Market.latest(s.crop, m.market).modal, color: m.market === s.market ? Charts.palette[1] : undefined }));
    const last30 = series.slice(-30);
    const hist = series.slice(-45);
    const labels = [...hist.map((r) => Charts.shortDate(r.date)), ...(fc ? fc.points.map((p) => Charts.shortDate(p.date)) : [])];
    const actual = [...hist.map((r) => r.modal), ...(fc ? fc.points.map(() => null) : [])];
    const pred = [...hist.map((r, i) => (i === hist.length - 1 ? r.modal : null)), ...(fc ? fc.points.map((p) => p.modal) : [])];
    const band = [...hist.map(() => null), ...(fc ? fc.points.map((p) => ({ low: p.low, high: p.high })) : [])];
    const qtyQ = Market.toQuintal(Number(s.qty) || 1, s.unit);
    const recs = Market.recommend({ crop: s.crop, quantityQuintal: qtyQ, state: u?.state || s.state, district: u?.district || s.district }).slice(0, 5);
    const geo = Market.states().map((st) => ({ state: st, avg: Market.avgLatest(s.crop, { state: st }) })).filter((r) => r.avg).sort((a, b) => b.avg - a.avg);

    return `<div class="container" style="padding:26px 16px 40px">
      <div class="page-title"><div><span class="eyebrow">AI market intelligence</span><h1 style="font-size:2rem">Market price insights</h1></div>${UI.sample("Sample dataset, not verified real-time prices")}</div>
      <div class="hint hint-gold" style="margin-bottom:16px">ℹ️ Live Agmarknet / data.gov.in / eNAM data is not connected in this browser version, so these prices come from a <b>clearly labelled sample dataset</b> built from realistic price levels. Forecasts are <b>statistical estimates, not guaranteed future prices</b>.</div>
      <form class="card filters" id="mi-form" style="">
        <label class="field"><span>Crop</span>${UI.select("crop", Object.keys(CROP_BASE), s.crop)}</label>
        <label class="field"><span>State</span>${UI.select("state", [{ value: "", label: "All states" }, ...Market.states()], s.state)}</label>
        <label class="field"><span>District</span>${UI.select("district", [{ value: "", label: "All districts" }, ...Market.districts(s.state)], s.district)}</label>
        <label class="field"><span>Market</span>${UI.select("market", [{ value: "", label: "All markets" }, ...Market.marketsFor({ crop: s.crop, state: s.state, district: s.district }).map((m) => m.market)], s.market)}</label>
        <label class="field"><span>Your quantity</span><input type="number" name="qty" min="0.1" step="any" value="${s.qty}"></label>
        <label class="field"><span>Unit</span>${UI.select("unit", UNITS, s.unit)}</label>
      </form>
      ${noMatch ? `<p class="small" style="color:var(--danger)">${s.crop} is not traded in the selected location in this dataset. Showing all markets instead.</p>` : ""}
      <div class="stats stats-4 mt">
        ${UI.statCard("💹", UI.money(latest.modal), `Avg modal price /quintal`, `≈ ${UI.money(latest.modal / 100, 2)}/kg`)}
        ${UI.statCard(change7 >= 0 ? "📈" : "📉", `${change7 > 0 ? "+" : ""}${change7}%`, "7-day change")}
        ${UI.statCard(change30 >= 0 ? "📈" : "📉", `${change30 > 0 ? "+" : ""}${change30}%`, "30-day change")}
        ${UI.statCard("🔮", fc ? UI.money(fc.points[6].modal) : "—", "7-day estimate", fc ? `range ${UI.money(fc.points[6].low)}–${UI.money(fc.points[6].high)}` : "")}
      </div>
      <div class="grid g2">
        <div class="card"><h3>Historical trend & price estimate · ${s.crop}</h3>${Charts.line([{ name: "Average modal price", values: actual }, { name: "Estimate (linear regression)", values: pred, dashed: true, color: Charts.palette[1], band }], labels, { valuePrefix: "₹" })}
          <p class="small muted mb0">${fc ? fc.model : ""}. Shaded area = likely range (95%). Estimate only, not a guarantee.</p></div>
        <div class="card"><h3>Market-wise price comparison · ${s.crop}</h3>${Charts.bar(marketBars, { valuePrefix: "₹", unit: "/q" })}<p class="small muted mb0">Latest modal price per quintal${s.state ? " in " + s.state : ""}.</p></div>
        <div class="card"><h3>Crop-wise prices (all markets)</h3>${Charts.bar(cropBars, { valuePrefix: "₹", unit: "/q" })}<p class="small muted mb0">Average latest modal price per quintal.</p></div>
        <div class="card"><h3>Demand analysis · arrivals (tonnes/day)</h3>${Charts.line([{ name: "Market arrivals", values: last30.map((r) => r.arrivals), color: Charts.palette[2] }], last30.map((r) => Charts.shortDate(r.date)))}<p class="small muted mb0">Lower arrivals than usual usually mean higher demand pressure on prices.</p></div>
      </div>

      <div class="card mt"><div class="row-between"><h3 class="mb0">📍 Recommended selling markets for ${UI.num(s.qty)} ${s.unit} of ${s.crop}</h3><span class="small muted">${u?.district ? `From ${UI.esc(u.district)}, ${UI.esc(u.state)}` : "Log in as a farmer to use your location"}</span></div>
        <div class="table-wrap mt"><table class="table"><thead><tr><th>#</th><th>Market</th><th>Modal price</th><th>Est. transport</th><th>Net price</th><th>Est. income</th><th>Demand</th><th>7-day trend</th><th>Why</th></tr></thead><tbody>
        ${recs.map((r, i) => `<tr class="${i === 0 ? "lead-row" : ""}"><td>${i + 1}</td><td><b>${UI.esc(r.market)}</b><div class="small muted">${UI.esc(r.district)}, ${UI.esc(r.state)}</div></td><td class="nowrap">${UI.money(r.modal)}/q</td><td class="nowrap">${UI.money(r.transport)}/q</td><td class="nowrap"><b>${UI.money(r.net)}/q</b></td><td class="nowrap">${UI.money(r.estIncome)}</td><td>${r.demand}</td><td class="nowrap">${r.change > 0 ? "+" : ""}${r.change}%</td><td class="small">${r.reasons.slice(1).join(" · ")}</td></tr>`).join("")}
        </tbody></table></div>
        <p class="small muted mb0">Ranking combines price, assumed transport cost from your location, demand (arrivals) and recent trend. Transport costs are rough assumptions. Compare with your live AgriConnect bids before deciding.</p>
      </div>

      <div class="grid g2 mt">
        <div class="card"><h3>🗺️ Geographical insights · ${s.crop}</h3>
          ${geo.map((g, i) => `<div class="list-item"><b style="width:24px">${i + 1}</b><div class="grow">${UI.esc(g.state)}</div><div style="flex:2;background:var(--green-100);border-radius:6px;height:12px;overflow:hidden"><div style="width:${Math.round((g.avg / geo[0].avg) * 100)}%;height:100%;background:var(--green-700)"></div></div><b class="nowrap" style="width:90px;text-align:right">${UI.money(g.avg)}</b></div>`).join("")}
        </div>
        <div class="card"><h3>Latest prices by market · ${s.crop}</h3><div class="table-wrap"><table class="table"><thead><tr><th>Market</th><th>Min</th><th>Max</th><th>Modal</th><th>Date</th><th>Source</th></tr></thead><tbody>
          ${markets.map((m) => { const r = Market.latest(s.crop, m.market); return `<tr><td>${UI.esc(m.market)}<div class="small muted">${UI.esc(m.state)}</div></td><td>${UI.money(r.min)}</td><td>${UI.money(r.max)}</td><td><b>${UI.money(r.modal)}</b></td><td class="small">${UI.date(r.date)}</td><td>${UI.sample("SAMPLE")}</td></tr>`; }).join("")}
        </tbody></table></div></div>
      </div>
    </div>`;
  },
  mount(root) {
    const form = root.querySelector("#mi-form");
    form.addEventListener("change", (e) => {
      const f = UI.formData(form);
      if (e.target.name === "state") { f.district = ""; f.market = ""; }
      if (e.target.name === "district" || e.target.name === "crop") f.market = "";
      this.sel = { ...this.sel, ...f };
      history.replaceState(null, "", "#/market");
      App.render(false);
    });
  },
  live() {},
};
