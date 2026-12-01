/* =========================================================
   db.js — the "database" of this browser version.
   Data is saved in the browser's localStorage as tables (arrays of rows),
   very similar to MySQL tables in the full-stack version.

   Live updates: every change is announced to other open tabs (storage event +
   BroadcastChannel), so a farmer tab and buyer tabs see new bids instantly.
   ========================================================= */
const DB = {
  KEY: "agriconnect_db_v1",
  TABLES: ["users", "products", "bids", "bid_history", "transactions", "notifications",
           "reward_history", "equipment", "company_offers", "cart", "orders", "wallet_transactions",
           "complaints", "vouchers"],
  data: null,
  listeners: [],
  channel: null,

  init() {
    this.data = this.read();
    if (!this.data) {
      this.data = Seed.create();
      this.write();
    }
    try {
      this.channel = new BroadcastChannel("agriconnect_live");
      this.channel.onmessage = () => this.reloadFromStorage();
    } catch (e) { /* not supported - storage event still works */ }
    window.addEventListener("storage", (e) => { if (e.key === this.KEY) this.reloadFromStorage(); });
  },

  read() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      this.TABLES.forEach((t) => { d[t] = d[t] || []; d.seq[t] = d.seq[t] || 0; });
      return d;
    } catch (e) { return null; }
  },

  write() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
    } catch (e) {
      UI.toast("Storage is full. Try smaller images or reset demo data in Admin.", "error");
      throw e;
    }
  },

  reloadFromStorage() {
    const fresh = this.read();
    if (fresh) { this.data = fresh; this.emit({ remote: true }); }
  },

  /* Run a change safely: re-read the latest data first (another tab may have
     changed it), apply the change, save, then notify everyone. Similar to a
     database transaction with row locking. If fn throws, nothing is saved. */
  tx(fn) {
    const latest = this.read();
    if (latest) this.data = latest;
    const snapshot = JSON.stringify(this.data);
    let result;
    try {
      result = fn(this.data);
      this.write();
    } catch (err) {
      this.data = JSON.parse(snapshot);
      throw err;
    }
    try { this.channel && this.channel.postMessage({ t: Date.now() }); } catch (e) {}
    this.emit({ remote: false });
    return result;
  },

  onChange(fn) { this.listeners.push(fn); },
  emit(info) { this.listeners.forEach((fn) => fn(info)); },

  // ---- table helpers (use inside tx for writes) ----
  all(table) { return this.data[table]; },
  get(table, id) { return this.data[table].find((r) => r.id === Number(id)); },
  where(table, pred) { return this.data[table].filter(pred); },
  insert(table, row) {
    this.data.seq[table] = (this.data.seq[table] || 0) + 1;
    const rec = { id: this.data.seq[table], created_at: new Date().toISOString(), ...row };
    this.data[table].push(rec);
    return rec;
  },
  update(table, id, patch) {
    const row = this.get(table, id);
    if (!row) throw new Error(`${table} #${id} not found`);
    Object.assign(row, patch, { updated_at: new Date().toISOString() });
    return row;
  },
  remove(table, id) {
    this.data[table] = this.data[table].filter((r) => r.id !== Number(id));
  },

  reset() {
    localStorage.removeItem(this.KEY);
    this.data = Seed.create();
    this.write();
    try { this.channel && this.channel.postMessage({ reset: true }); } catch (e) {}
    this.emit({ remote: false });
  },

  sizeKB() {
    try { return Math.round((localStorage.getItem(this.KEY) || "").length / 1024); } catch (e) { return 0; }
  },
};
