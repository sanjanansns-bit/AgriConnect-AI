/* =========================================================
   charts.js — lightweight SVG charts (work offline, no library needed).
   The full-stack React version uses Chart.js; these draw the same
   bar and line charts directly as SVG.
   ========================================================= */
const Charts = {
  palette: ["#1f5a36", "#e2a924", "#3c8a55", "#8a6d1f", "#6aa77c", "#b5651d"],

  _fmt(v) {
    if (Math.abs(v) >= 100000) return (v / 100000).toFixed(1) + "L";
    if (Math.abs(v) >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k";
    return String(Math.round(v * 100) / 100);
  },
  _ticks(min, max, count = 4) {
    if (min === max) { max = min + 1; }
    const raw = (max - min) / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 1000) / 1000);
    return out;
  },

  // data: [{label, value, color?}]
  bar(data, { height = 240, valuePrefix = "", highlight = -1, unit = "" } = {}) {
    if (!data.length) return UI.empty("📊", "No data to show yet.");
    const W = 600, H = height, L = 48, R = 12, T = 16, B = 46;
    const max = Math.max(...data.map((d) => d.value), 0);
    const ticks = this._ticks(0, max || 1);
    const top = ticks[ticks.length - 1];
    const bw = (W - L - R) / data.length;
    const y = (v) => T + (H - T - B) * (1 - v / top);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" preserveAspectRatio="none">`;
    ticks.forEach((tk) => { s += `<line x1="${L}" x2="${W - R}" y1="${y(tk)}" y2="${y(tk)}" class="grid"/><text x="${L - 6}" y="${y(tk) + 4}" text-anchor="end" class="axis">${valuePrefix}${this._fmt(tk)}</text>`; });
    data.forEach((d, i) => {
      const x = L + i * bw + bw * 0.18, w = bw * 0.64, h = Math.max(0, H - B - y(d.value));
      const color = d.color || (i === highlight ? this.palette[1] : this.palette[0]);
      s += `<rect x="${x}" y="${y(d.value)}" width="${w}" height="${h}" rx="4" fill="${color}"><title>${UI.esc(d.label)}: ${valuePrefix}${UI.num(d.value)}${unit}</title></rect>`;
      const label = d.label.length > 11 ? d.label.slice(0, 10) + "…" : d.label;
      s += `<text x="${x + w / 2}" y="${H - B + 16}" text-anchor="middle" class="axis">${UI.esc(label)}</text>`;
      if (data.length <= 12) s += `<text x="${x + w / 2}" y="${y(d.value) - 5}" text-anchor="middle" class="val">${valuePrefix}${this._fmt(d.value)}</text>`;
    });
    return s + "</svg>";
  },

  // series: [{name, values:[number|null], color?, dashed?, band?:[{low,high}|null]}], labels: [string]
  line(series, labels, { height = 260, valuePrefix = "", everyNthLabel } = {}) {
    if (!labels.length) return UI.empty("📈", "No data to show yet.");
    const W = 600, H = height, L = 52, R = 14, T = 14, B = 34;
    const vals = [];
    series.forEach((se) => { se.values.forEach((v) => v != null && vals.push(v)); (se.band || []).forEach((b) => b && vals.push(b.low, b.high)); });
    const ticks = this._ticks(Math.min(...vals), Math.max(...vals));
    const lo = ticks[0], hi = ticks[ticks.length - 1];
    const x = (i) => L + (W - L - R) * (labels.length === 1 ? 0.5 : i / (labels.length - 1));
    const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" preserveAspectRatio="none">`;
    ticks.forEach((tk) => { s += `<line x1="${L}" x2="${W - R}" y1="${y(tk)}" y2="${y(tk)}" class="grid"/><text x="${L - 6}" y="${y(tk) + 4}" text-anchor="end" class="axis">${valuePrefix}${this._fmt(tk)}</text>`; });
    const nth = everyNthLabel || Math.max(1, Math.ceil(labels.length / 6));
    labels.forEach((lb, i) => { if (i % nth === 0 || i === labels.length - 1) s += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" class="axis">${UI.esc(lb)}</text>`; });
    series.forEach((se, si) => {
      const color = se.color || this.palette[si % this.palette.length];
      if (se.band) {
        const pts = se.band.map((b, i) => (b ? [i, b] : null)).filter(Boolean);
        if (pts.length) {
          const up = pts.map(([i, b]) => `${x(i)},${y(b.high)}`).join(" ");
          const down = pts.slice().reverse().map(([i, b]) => `${x(i)},${y(b.low)}`).join(" ");
          s += `<polygon points="${up} ${down}" fill="${color}" opacity="0.13"/>`;
        }
      }
      const pts = se.values.map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean);
      s += `<polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2.4" ${se.dashed ? 'stroke-dasharray="6 5"' : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
      se.values.forEach((v, i) => { if (v != null && (se.values.length <= 20 || i === se.values.length - 1)) s += `<circle cx="${x(i)}" cy="${y(v)}" r="3.2" fill="${color}"><title>${UI.esc(se.name)} · ${UI.esc(labels[i])}: ${valuePrefix}${UI.num(v)}</title></circle>`; });
    });
    s += "</svg>";
    const legend = series.length > 1 ? `<div class="legend">${series.map((se, si) => `<span><i style="background:${se.color || this.palette[si % this.palette.length]}"></i>${UI.esc(se.name)}</span>`).join("")}</div>` : "";
    return s + legend;
  },

  shortDate(iso) { const d = new Date(iso); return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }); },
};
