/* =========================================================
   ui.js — small helpers used by every page
   ========================================================= */
const UI = {
  // Escape text before putting it into HTML (prevents broken pages / script injection)
  esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },
  money(n, decimals) {
    const v = Number(n || 0);
    const d = decimals ?? (Math.abs(v) < 100 && v % 1 !== 0 ? 2 : (v % 1 !== 0 ? 2 : 0));
    return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
  },
  num(n) { return Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); },
  date(iso) { return iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"; },
  dateTime(iso) { return iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"; },
  time(iso) { return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }); },
  ago(iso) {
    const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 45) return "just now";
    if (s < 3600) return Math.round(s / 60) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    return Math.round(s / 86400) + " d ago";
  },
  countdown(endIso) {
    const ms = new Date(endIso).getTime() - Date.now();
    if (ms <= 0) return "Ended";
    const s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
    const pad = (x) => String(x).padStart(2, "0");
    return (dd ? dd + "d " : "") + pad(hh) + ":" + pad(mm) + ":" + pad(ss);
  },
  crop(name) {
    return CROPS.find((c) => c.name.toLowerCase() === String(name).toLowerCase()) || { name, emoji: "🌱", color: "#e8f4ea", category: "other" };
  },
  thumb(p, size = "md") {
    if (p.image) return `<img class="thumb thumb-${size}" src="${p.image}" alt="${UI.esc(p.crop_name)}">`;
    const c = UI.crop(p.crop_name);
    if (PHOTOS[c.name]) return Img.tag(c.name, { w: size === "lg" ? 900 : size === "sm" ? 160 : 600, cls: `thumb thumb-${size}`, emoji: c.emoji, bg: c.color, eager: size === "lg" });
    return `<div class="thumb thumb-${size}" style="background:${c.color}" aria-hidden="true">${c.emoji}</div>`;
  },
  badge(status) {
    const map = {
      active: ["Active", "ok"], sold: ["Sold", "gold"], closed: ["Closed", "grey"], withdrawn: ["Withdrawn", "grey"],
      accepted: ["Accepted", "ok"], rejected: ["Rejected", "error"], leading: ["Leading", "gold"], outbid: ["Outbid", "grey"],
      completed: ["Completed", "ok"], pending_payment: ["Awaiting payment", "wait"], cancelled: ["Cancelled", "grey"], refunded: ["Refunded", "wait"],
      success: ["Success", "ok"], failed: ["Failed", "error"], placed: ["Placed", "wait"], processing: ["Processing", "wait"],
      shipped: ["Shipped", "wait"], delivered: ["Delivered", "ok"], open: ["Open", "wait"], in_review: ["In review", "wait"], resolved: ["Resolved", "ok"],
      verified: ["Verified", "ok"], unverified: ["Not verified", "wait"], inactive: ["Inactive", "error"], ended: ["Bidding ended", "grey"],
    };
    const [label, cls] = map[status] || [status, "grey"];
    return `<span class="badge badge-${cls}">${label}</span>`;
  },
  sample(text = "Sample") { return `<span class="badge badge-demo">${UI.esc(text)}</span>`; },

  toast(msg, type = "ok") {
    const box = document.getElementById("toasts");
    const el = document.createElement("div");
    el.className = "toast toast-" + type;
    el.setAttribute("role", "status");
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.classList.add("hide"), 3800);
    setTimeout(() => el.remove(), 4300);
  },

  modal(title, bodyHtml, onMount) {
    const root = document.getElementById("modal-root");
    root.innerHTML = `<div class="modal-backdrop" data-close="1"><div class="modal" role="dialog" aria-modal="true" aria-label="${UI.esc(title)}">
      <div class="modal-head"><h3>${UI.esc(title)}</h3><button class="icon-btn-plain" data-close="1" aria-label="Close">✕</button></div>
      <div class="modal-body">${bodyHtml}</div></div></div>`;
    const close = () => { root.innerHTML = ""; setTimeout(() => typeof App !== "undefined" && App.flushPending(), 30); };
    root.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", (e) => { if (e.target === el) close(); }));
    const first = root.querySelector("input,select,textarea,button:not([data-close])");
    if (first) setTimeout(() => first.focus(), 30);
    if (onMount) onMount(root.querySelector(".modal"), close);
    return close;
  },

  confirm(title, message, okLabel = "Confirm") {
    return new Promise((resolve) => {
      UI.modal(title, `<p>${message}</p><div class="form-actions"><button class="btn btn-outline" data-no>Cancel</button><button class="btn btn-primary" data-yes>${UI.esc(okLabel)}</button></div>`,
        (m, close) => {
          m.querySelector("[data-yes]").onclick = () => { close(); resolve(true); };
          m.querySelector("[data-no]").onclick = () => { close(); resolve(false); };
        });
    });
  },

  formData(form) {
    const o = {};
    new FormData(form).forEach((v, k) => { o[k] = typeof v === "string" ? v.trim() : v; });
    return o;
  },

  // Reads an image file, shrinks it (keeps browser storage small) and returns a data URL
  readImage(file, maxSize = 520) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) return reject(new Error("Please choose an image file (JPG or PNG)."));
      if (file.size > 8 * 1024 * 1024) return reject(new Error("Image is larger than 8 MB."));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.72));
        };
        img.onerror = () => reject(new Error("Could not read this image."));
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  empty(icon, text, actionHtml = "") {
    return `<div class="empty"><div class="empty-icon">${icon}</div><p>${text}</p>${actionHtml}</div>`;
  },

  statCard(icon, value, label, sub = "") {
    return `<div class="stat-card"><div class="stat-icon">${icon}</div><div><b>${value}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</div></div>`;
  },

  select(name, options, value, attrs = "") {
    const opts = Array.isArray(options) ? options.map((o) => (typeof o === "object" ? o : { value: o, label: o })) : Object.entries(options).map(([value, label]) => ({ value, label }));
    return `<select name="${name}" ${attrs}>${opts.map((o) => `<option value="${UI.esc(o.value)}" ${String(o.value) === String(value ?? "") ? "selected" : ""}>${UI.esc(o.label)}</option>`).join("")}</select>`;
  },
};
