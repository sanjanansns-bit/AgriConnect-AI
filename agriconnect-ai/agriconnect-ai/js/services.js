/* =========================================================
   services.js — ALL business rules live here (bidding, wallet,
   rewards, orders, notifications). Pages only call these functions.
   Every write runs inside DB.tx(), so it either fully succeeds or
   changes nothing. Functions throw Error("message") when a rule fails.
   ========================================================= */
const Svc = {
  // ================= helpers =================
  _notify(userId, type, title, message, link = "") {
    return DB.insert("notifications", { user_id: userId, type, title, message, link, is_read: false });
  },
  // Awards points once per rule + reference. Returns true if new points were added.
  _award(farmerId, code, ref) {
    const rule = REWARD_RULES[code];
    if (!rule) throw new Error("Unknown reward rule " + code);
    const exists = DB.all("reward_history").some((r) => r.farmer_id === farmerId && r.action_code === code && r.reference_key === ref);
    if (exists) return false;
    DB.insert("reward_history", { farmer_id: farmerId, action_code: code, reference_key: ref, points: rule.points, description: rule.label });
    if (!["daily_login", "agribot_used"].includes(code)) this._notify(farmerId, "reward", `+${rule.points} reward points`, rule.label, "#/farmer/rewards");
    return true;
  },
  _code(prefix) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return `${prefix}-${d}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  },
  _walletEntry(buyer, type, status, amount, description, extra = {}) {
    return DB.insert("wallet_transactions", { buyer_id: buyer.id, reference: this._code("DEMO"), type, status, amount, balance_after: buyer.wallet_balance, method: extra.method || "Wallet", description, ...extra });
  },
  _lowBalanceCheck(buyer) {
    if (buyer.wallet_balance < WALLET_LOW_BALANCE) {
      this._notify(buyer.id, "wallet_low", "Low wallet balance", `Your demo wallet balance is ${UI.money(buyer.wallet_balance)}. Add test funds to keep bidding smoothly.`, "#/buyer/wallet");
    }
  },
  _requireRole(user, role) {
    if (!user || user.role !== role) throw new Error(`Only ${role}s can do this.`);
  },

  // ================= reads =================
  points(farmerId) {
    const rows = DB.where("reward_history", (r) => r.farmer_id === farmerId);
    const earned = rows.filter((r) => r.points > 0).reduce((s, r) => s + r.points, 0);
    const redeemed = -rows.filter((r) => r.points < 0).reduce((s, r) => s + r.points, 0);
    return { balance: earned - redeemed, earned, redeemed, rows: rows.slice().reverse() };
  },
  productBids(productId) {
    return DB.where("bids", (b) => b.product_id === Number(productId)).sort((a, b) => b.amount - a.amount || new Date(a.updated_at) - new Date(b.updated_at));
  },
  liveBids(productId) { return this.productBids(productId).filter((b) => b.status === "active"); },
  highest(productId) { return this.liveBids(productId)[0] || null; },
  isOpen(p) { return p.status === "active" && new Date(p.auction_end_at).getTime() > Date.now(); },
  unread(userId) { return DB.where("notifications", (n) => n.user_id === userId && !n.is_read).length; },
  userName(id) { const u = DB.get("users", id); return u ? u.full_name : "Unknown"; },
  priceUnitLabel(p) { return "/" + p.unit; },

  // ================= products =================
  validateProduct(f) {
    const need = ["crop_name", "category", "quantity", "unit", "quality", "harvest_date", "expected_price", "min_price", "village", "district", "state"];
    for (const k of need) if (!f[k]) throw new Error("Please fill in all required fields.");
    const q = Number(f.quantity), e = Number(f.expected_price), m = Number(f.min_price);
    if (!(q > 0)) throw new Error("Quantity must be more than 0.");
    if (!(m > 0)) throw new Error("Minimum acceptable price must be more than 0.");
    if (e < m) throw new Error("Expected price cannot be lower than the minimum acceptable price.");
    if (!UNITS.includes(f.unit)) throw new Error("Choose a valid unit.");
    const harvest = new Date(f.harvest_date);
    if (isNaN(harvest)) throw new Error("Enter a valid harvest date.");
    if (harvest.getTime() > Date.now() + 60 * 86400000) throw new Error("Harvest date can be at most 60 days in the future.");
  },

  createProduct(farmer, f) {
    this._requireRole(farmer, "farmer");
    return DB.tx(() => {
      this.validateProduct(f);
      const hours = Number(f.duration_hours || 24);
      const p = DB.insert("products", {
        farmer_id: farmer.id, crop_name: f.crop_name === "Other" ? (f.other_crop || "Other") : f.crop_name, category: f.category,
        quantity: Number(f.quantity), unit: f.unit, quality: f.quality, harvest_date: f.harvest_date,
        expected_price: Number(f.expected_price), min_price: Number(f.min_price), village: f.village, district: f.district, state: f.state,
        description: f.description || "", image: f.image || "", status: "active",
        auction_end_at: new Date(Date.now() + hours * 3600000).toISOString(),
      });
      this._award(farmer.id, "product_listed", "product:" + p.id);
      if (p.image && p.description.length >= 20) this._award(farmer.id, "quality_listing", "product:" + p.id);
      DB.where("users", (u) => u.role === "buyer" && u.is_active).forEach((b) =>
        this._notify(b.id, "product_new", `New listing: ${p.crop_name}`, `${UI.num(p.quantity)} ${p.unit} from ${p.district}, ${p.state}. Expected ${UI.money(p.expected_price)}/${p.unit}.`, "#/product/" + p.id));
      return p;
    });
  },

  updateProduct(farmer, id, f) {
    return DB.tx(() => {
      const p = DB.get("products", id);
      if (!p || p.farmer_id !== farmer.id) throw new Error("Listing not found.");
      if (p.status !== "active") throw new Error("Only active listings can be edited.");
      this.validateProduct({ ...p, ...f });
      const hasBids = this.liveBids(p.id).length > 0;
      if (hasBids && Number(f.min_price) > p.min_price) throw new Error("You cannot raise the minimum price after bids have been placed.");
      if (hasBids && Number(f.quantity) < Math.max(...this.liveBids(p.id).map((b) => b.quantity))) throw new Error("Quantity cannot be lower than a quantity buyers have already bid for.");
      const patch = {
        crop_name: f.crop_name === "Other" ? (f.other_crop || p.crop_name) : f.crop_name, category: f.category, quantity: Number(f.quantity), unit: hasBids ? p.unit : f.unit,
        quality: f.quality, harvest_date: f.harvest_date, expected_price: Number(f.expected_price), min_price: Number(f.min_price),
        village: f.village, district: f.district, state: f.state, description: f.description || "",
      };
      if (f.image) patch.image = f.image;
      if (f.remove_image === "1") patch.image = "";
      DB.update("products", p.id, patch);
      if ((patch.image || p.image) && patch.description.length >= 20) this._award(farmer.id, "quality_listing", "product:" + p.id);
      return p;
    });
  },

  // Close without selling (or withdraw). Rejects all live bids.
  closeProduct(farmer, id, status = "closed") {
    return DB.tx(() => {
      const p = DB.get("products", id);
      if (!p || (farmer.role !== "admin" && p.farmer_id !== farmer.id)) throw new Error("Listing not found.");
      if (p.status !== "active") throw new Error("This listing is already " + p.status + ".");
      DB.update("products", p.id, { status });
      this.liveBids(p.id).forEach((b) => {
        DB.update("bids", b.id, { status: "rejected" });
        DB.insert("bid_history", { bid_id: b.id, product_id: p.id, buyer_id: b.buyer_id, amount: b.amount, quantity: b.quantity, action: "rejected" });
        this._notify(b.buyer_id, "bid_rejected", `Listing closed: ${p.crop_name}`, `The ${p.crop_name} listing was closed, so your bid of ${UI.money(b.amount)}/${p.unit} was not accepted.`, "#/buyer/bids");
      });
    });
  },

  deleteProduct(farmer, id) {
    return DB.tx(() => {
      const p = DB.get("products", id);
      if (!p || p.farmer_id !== farmer.id) throw new Error("Listing not found.");
      if (DB.all("bids").some((b) => b.product_id === p.id)) throw new Error("This listing has bids, so it is kept for the records. Use “Close listing” instead.");
      DB.remove("products", p.id);
    });
  },

  // ================= bidding =================
  placeBid(buyer, productId, f) {
    this._requireRole(buyer, "buyer");
    return DB.tx(() => {
      const p = DB.get("products", productId);
      if (!p) throw new Error("Listing not found.");
      if (!this.isOpen(p)) throw new Error("Bidding is closed for this listing.");
      const amount = Math.round(Number(f.amount) * 100) / 100;
      const qty = Number(f.quantity);
      if (!(amount > 0)) throw new Error("Enter a valid bid amount.");
      if (!(qty > 0)) throw new Error("Enter a valid quantity.");
      if (qty > p.quantity) throw new Error(`Only ${UI.num(p.quantity)} ${p.unit} is available.`);
      if (amount < p.min_price) throw new Error(`Bid must be at least the farmer's minimum price of ${UI.money(p.min_price)}/${p.unit}.`);
      const top = this.highest(p.id);
      if (top && amount <= top.amount) throw new Error(`Your bid must be higher than the current highest bid of ${UI.money(top.amount)}/${p.unit}.`);

      let bid = DB.all("bids").find((b) => b.product_id === p.id && b.buyer_id === buyer.id);
      let action = "placed";
      if (bid) {
        if (bid.status !== "active") throw new Error("Your earlier bid on this listing was " + bid.status + ". You cannot bid again.");
        if (amount <= bid.amount) throw new Error("A new bid must be higher than your previous bid.");
        DB.update("bids", bid.id, { amount, quantity: qty, delivery: f.delivery || bid.delivery });
        action = "increased";
      } else {
        bid = DB.insert("bids", { product_id: p.id, buyer_id: buyer.id, amount, quantity: qty, delivery: f.delivery || "", status: "active", updated_at: new Date().toISOString() });
      }
      DB.insert("bid_history", { bid_id: bid.id, product_id: p.id, buyer_id: buyer.id, amount, quantity: qty, action });

      const isFirst = !top;
      this._notify(p.farmer_id, isFirst ? "bid_new" : "bid_higher", isFirst ? `New bid on your ${p.crop_name}` : `Higher bid on your ${p.crop_name}`,
        `${buyer.full_name} bid ${UI.money(amount)}/${p.unit} for ${UI.num(qty)} ${p.unit}.`, "#/product/" + p.id);
      if (top && top.buyer_id !== buyer.id) {
        this._notify(top.buyer_id, "bid_outbid", "You've been outbid", `A higher bid of ${UI.money(amount)}/${p.unit} was placed on ${p.crop_name}. Raise your bid to stay in the lead.`, "#/product/" + p.id);
      }
      return bid;
    });
  },

  withdrawBid(buyer, bidId) {
    return DB.tx(() => {
      const b = DB.get("bids", bidId);
      if (!b || b.buyer_id !== buyer.id) throw new Error("Bid not found.");
      if (b.status !== "active") throw new Error("Only active bids can be withdrawn.");
      const p = DB.get("products", b.product_id);
      if (this.highest(p.id)?.id === b.id && this.liveBids(p.id).length > 0) throw new Error("The leading bid cannot be withdrawn while bidding is live.");
      DB.update("bids", b.id, { status: "withdrawn" });
      DB.insert("bid_history", { bid_id: b.id, product_id: p.id, buyer_id: buyer.id, amount: b.amount, quantity: b.quantity, action: "withdrawn" });
    });
  },

  rejectBid(farmer, bidId) {
    return DB.tx(() => {
      const b = DB.get("bids", bidId);
      const p = b && DB.get("products", b.product_id);
      if (!b || p.farmer_id !== farmer.id) throw new Error("Bid not found.");
      if (b.status !== "active") throw new Error("This bid is already " + b.status + ".");
      DB.update("bids", b.id, { status: "rejected" });
      DB.insert("bid_history", { bid_id: b.id, product_id: p.id, buyer_id: b.buyer_id, amount: b.amount, quantity: b.quantity, action: "rejected" });
      this._notify(b.buyer_id, "bid_rejected", `Bid rejected: ${p.crop_name}`, `${farmer.full_name} rejected your bid of ${UI.money(b.amount)}/${p.unit}.`, "#/buyer/bids");
    });
  },

  // Accept one bid -> close listing, reject others, create transaction,
  // pay from buyer's prepaid wallet if possible, award farmer points.
  acceptBid(farmer, bidId) {
    return DB.tx(() => {
      const b = DB.get("bids", bidId);
      const p = b && DB.get("products", b.product_id);
      if (!b || p.farmer_id !== farmer.id) throw new Error("Bid not found.");
      if (p.status !== "active") throw new Error("This listing is already " + p.status + ".");
      if (b.status !== "active") throw new Error("This bid is " + b.status + " and cannot be accepted.");
      if (DB.all("transactions").some((t) => t.product_id === p.id)) throw new Error("A bid has already been accepted for this listing.");
      if (b.amount < p.min_price) throw new Error("This bid is below your minimum acceptable price.");

      DB.update("bids", b.id, { status: "accepted" });
      DB.insert("bid_history", { bid_id: b.id, product_id: p.id, buyer_id: b.buyer_id, amount: b.amount, quantity: b.quantity, action: "accepted" });
      this.liveBids(p.id).forEach((o) => {
        DB.update("bids", o.id, { status: "rejected" });
        DB.insert("bid_history", { bid_id: o.id, product_id: p.id, buyer_id: o.buyer_id, amount: o.amount, quantity: o.quantity, action: "rejected" });
        this._notify(o.buyer_id, "bid_rejected", `Bid not selected: ${p.crop_name}`, `The farmer accepted another offer for ${p.crop_name}. Thank you for bidding.`, "#/buyer/bids");
      });
      DB.update("products", p.id, { status: "sold" });

      const total = Math.round(b.amount * b.quantity * 100) / 100;
      const txn = DB.insert("transactions", { code: this._code("TXN"), product_id: p.id, bid_id: b.id, farmer_id: farmer.id, buyer_id: b.buyer_id, crop_name: p.crop_name, quantity: b.quantity, unit: p.unit, price_per_unit: b.amount, total_amount: total, status: "pending_payment" });
      this._notify(b.buyer_id, "bid_accepted", `🎉 Bid accepted: ${p.crop_name}`, `${farmer.full_name} accepted your bid of ${UI.money(b.amount)}/${p.unit} for ${UI.num(b.quantity)} ${p.unit}. Total ${UI.money(total)}.`, "#/buyer/purchases");

      const buyer = DB.get("users", b.buyer_id);
      if (buyer.wallet_balance >= total) {
        this._completePayment(buyer, txn);
      } else {
        this._notify(buyer.id, "payment_due", "Payment needed", `Your wallet balance (${UI.money(buyer.wallet_balance)}) is not enough for ${txn.code} (${UI.money(total)}). Add test funds and pay from Purchase History.`, "#/buyer/purchases");
        this._notify(farmer.id, "txn_pending", "Waiting for buyer payment", `${buyer.full_name} will complete payment for ${txn.code}.`, "#/farmer/history");
      }
      return txn;
    });
  },

  _completePayment(buyer, txn) {
    if (buyer.wallet_balance < txn.total_amount) throw new Error("Insufficient wallet balance.");
    buyer.wallet_balance = Math.round((buyer.wallet_balance - txn.total_amount) * 100) / 100;
    this._walletEntry(buyer, "payment", "success", txn.total_amount, `Payment for ${txn.crop_name} (${txn.code})`, { transaction_id: txn.id });
    DB.update("transactions", txn.id, { status: "completed", completed_at: new Date().toISOString() });
    this._award(txn.farmer_id, "transaction_completed", "txn:" + txn.id);
    this._notify(txn.farmer_id, "txn_completed", "Transaction completed", `${txn.code}: ${UI.money(txn.total_amount)} for ${UI.num(txn.quantity)} ${txn.unit} ${txn.crop_name} (simulated payment).`, "#/farmer/history");
    this._notify(buyer.id, "txn_completed", "Payment successful", `${UI.money(txn.total_amount)} paid from your demo wallet for ${txn.code}.`, "#/buyer/purchases");
    this._lowBalanceCheck(buyer);
  },

  payTransaction(buyer, txnId) {
    return DB.tx(() => {
      const txn = DB.get("transactions", txnId);
      if (!txn || txn.buyer_id !== buyer.id) throw new Error("Transaction not found.");
      if (txn.status !== "pending_payment") throw new Error("This transaction is already " + txn.status + ".");
      const fresh = DB.get("users", buyer.id);
      if (fresh.wallet_balance < txn.total_amount) throw new Error(`Insufficient balance. You need ${UI.money(txn.total_amount - fresh.wallet_balance)} more.`);
      this._completePayment(fresh, txn);
    });
  },

  // Admin cancels a transaction; completed ones are refunded to the wallet (simulated)
  cancelTransaction(admin, txnId, reason) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      const txn = DB.get("transactions", txnId);
      if (!txn) throw new Error("Transaction not found.");
      if (!["pending_payment", "completed"].includes(txn.status)) throw new Error("This transaction cannot be cancelled.");
      const buyer = DB.get("users", txn.buyer_id);
      if (txn.status === "completed") {
        buyer.wallet_balance = Math.round((buyer.wallet_balance + txn.total_amount) * 100) / 100;
        this._walletEntry(buyer, "refund", "success", txn.total_amount, `Refund for ${txn.code}: ${reason || "cancelled by admin"}`, { transaction_id: txn.id });
        DB.update("transactions", txn.id, { status: "refunded", cancel_reason: reason });
        this._notify(buyer.id, "refund", "Refund processed", `${UI.money(txn.total_amount)} was refunded to your demo wallet for ${txn.code}.`, "#/buyer/wallet");
      } else {
        DB.update("transactions", txn.id, { status: "cancelled", cancel_reason: reason });
        this._notify(buyer.id, "txn_cancelled", "Transaction cancelled", `${txn.code} was cancelled. ${reason || ""}`, "#/buyer/purchases");
      }
      this._notify(txn.farmer_id, "txn_cancelled", "Transaction cancelled", `${txn.code} was cancelled by the admin. ${reason || ""}`, "#/farmer/history");
    });
  },

  // ================= wallet (SIMULATED) =================
  addFunds(buyer, amount, method, simulateFailure) {
    this._requireRole(buyer, "buyer");
    return DB.tx(() => {
      const a = Math.round(Number(amount) * 100) / 100;
      if (!(a >= 1)) throw new Error("Enter an amount of at least ₹1.");
      if (a > WALLET_MAX_TOPUP) throw new Error(`Demo top-ups are limited to ${UI.money(WALLET_MAX_TOPUP)} at a time.`);
      const fresh = DB.get("users", buyer.id);
      if (simulateFailure) {
        const row = this._walletEntry(fresh, "deposit", "failed", a, "Demo payment failed (simulated)", { method });
        this._notify(fresh.id, "wallet_failed", "Demo payment failed", `Adding ${UI.money(a)} failed (simulated). No balance was changed.`, "#/buyer/wallet");
        return row;
      }
      fresh.wallet_balance = Math.round((fresh.wallet_balance + a) * 100) / 100;
      const row = this._walletEntry(fresh, "deposit", "success", a, "Added test funds (simulated)", { method });
      this._notify(fresh.id, "wallet_funded", "Wallet funded", `${UI.money(a)} test funds added. New balance ${UI.money(fresh.wallet_balance)}.`, "#/buyer/wallet");
      return row;
    });
  },

  // ================= notifications =================
  markRead(user, id) { DB.tx(() => { const n = DB.get("notifications", id); if (n && n.user_id === user.id) n.is_read = true; }); },
  markAllRead(user) { DB.tx(() => DB.where("notifications", (n) => n.user_id === user.id).forEach((n) => { n.is_read = true; })); },

  // ================= profile =================
  updateProfile(user, f) {
    return DB.tx(() => {
      const u = DB.get("users", user.id);
      if (!f.full_name) throw new Error("Name is required.");
      const err = Auth.validateEmail(f.email);
      if (err) throw new Error(err);
      if (DB.all("users").some((o) => o.id !== u.id && o.email.toLowerCase() === f.email.toLowerCase())) throw new Error("This email is used by another account.");
      const patch = { full_name: f.full_name, email: f.email.toLowerCase(), preferred_language: f.preferred_language || u.preferred_language };
      if (u.role === "farmer") Object.assign(patch, { village: f.village, district: f.district, state: f.state, farming_location: f.farming_location, crops_grown: f.crops_grown });
      if (u.role === "buyer") Object.assign(patch, { company_name: f.full_name, buyer_category: f.buyer_category, business_location: f.business_location });
      if (f.new_password) {
        if (u.password_hash !== Auth.hash(f.current_password || "", u.salt)) throw new Error("Current password is incorrect.");
        const pe = Auth.validatePassword(f.new_password);
        if (pe) throw new Error(pe);
        patch.salt = Auth.makeSalt();
        patch.password_hash = Auth.hash(f.new_password, patch.salt);
      }
      DB.update("users", u.id, patch);
      if (u.role === "farmer" && ["village", "district", "state", "farming_location", "crops_grown"].every((k) => u[k])) this._award(u.id, "profile_complete", "once");
      return u;
    });
  },

  // ================= equipment, cart, orders =================
  addToCart(user, equipmentId, qty = 1) {
    return DB.tx(() => {
      const e = DB.get("equipment", equipmentId);
      if (!e || !e.is_active) throw new Error("Product not available.");
      const row = DB.all("cart").find((c) => c.user_id === user.id && c.equipment_id === e.id);
      const newQty = (row ? row.quantity : 0) + Number(qty);
      if (newQty > e.stock) throw new Error(`Only ${e.stock} in stock.`);
      if (row) row.quantity = newQty; else DB.insert("cart", { user_id: user.id, equipment_id: e.id, quantity: Number(qty) });
    });
  },
  setCartQty(user, cartId, qty) {
    return DB.tx(() => {
      const row = DB.get("cart", cartId);
      if (!row || row.user_id !== user.id) throw new Error("Cart item not found.");
      const q = Number(qty);
      if (q <= 0) { DB.remove("cart", row.id); return; }
      const e = DB.get("equipment", row.equipment_id);
      if (q > e.stock) throw new Error(`Only ${e.stock} in stock.`);
      row.quantity = q;
    });
  },
  cartSummary(user) {
    const items = DB.where("cart", (c) => c.user_id === user.id).map((c) => ({ ...c, e: DB.get("equipment", c.equipment_id) })).filter((c) => c.e);
    const subtotal = items.reduce((s, c) => s + c.e.discounted_price * c.quantity, 0);
    const maxPoints = items.reduce((s, c) => s + c.e.max_points * c.quantity, 0);
    const balance = user.role === "farmer" ? this.points(user.id).balance : 0;
    const usablePoints = Math.min(maxPoints, balance, Math.floor(subtotal / POINT_VALUE_RUPEES));
    return { items, subtotal, maxPoints, balance, usablePoints };
  },
  placeOrder(user, f) {
    return DB.tx(() => {
      const s = this.cartSummary(DB.get("users", user.id));
      if (!s.items.length) throw new Error("Your cart is empty.");
      if (!f.address) throw new Error("Please enter a delivery address.");
      const pts = Math.max(0, Math.floor(Number(f.points || 0)));
      if (pts > s.usablePoints) throw new Error(`You can use at most ${s.usablePoints} points on this order.`);
      s.items.forEach((c) => { if (c.quantity > c.e.stock) throw new Error(`${c.e.name}: only ${c.e.stock} in stock.`); });
      const discount = pts * POINT_VALUE_RUPEES;
      const order = DB.insert("orders", {
        number: this._code("ORD"), user_id: user.id, address: f.address, status: "placed",
        items: s.items.map((c) => ({ equipment_id: c.e.id, name: c.e.name, unit_price: c.e.discounted_price, quantity: c.quantity })),
        subtotal: s.subtotal, points_used: pts, points_discount: discount, total: s.subtotal - discount, payment: "Pay on delivery (demo order)",
        status_history: [{ status: "placed", at: new Date().toISOString() }],
      });
      s.items.forEach((c) => { DB.get("equipment", c.e.id).stock -= c.quantity; DB.remove("cart", c.id); });
      if (pts > 0) DB.insert("reward_history", { farmer_id: user.id, action_code: "redeem_order", reference_key: "order:" + order.id, points: -pts, description: `Redeemed on order ${order.number}` });
      this._notify(user.id, "order_status", "Order placed", `${order.number} placed. Total ${UI.money(order.total)}${pts ? ` after ${pts} points` : ""}.`, "#/orders");
      return order;
    });
  },
  cancelOrder(user, orderId) {
    return DB.tx(() => {
      const o = DB.get("orders", orderId);
      if (!o || (o.user_id !== user.id && user.role !== "admin")) throw new Error("Order not found.");
      if (!["placed", "processing"].includes(o.status)) throw new Error("This order can no longer be cancelled.");
      this._setOrderStatus(o, "cancelled");
      o.items.forEach((it) => { const e = DB.get("equipment", it.equipment_id); if (e) e.stock += it.quantity; });
      if (o.points_used > 0) DB.insert("reward_history", { farmer_id: o.user_id, action_code: "points_returned", reference_key: "order:" + o.id, points: o.points_used, description: `Points returned for cancelled order ${o.number}` });
    });
  },
  _setOrderStatus(o, status) {
    o.status = status;
    o.status_history = [...(o.status_history || []), { status, at: new Date().toISOString() }];
    this._notify(o.user_id, "order_status", `Order ${status}`, `Your order ${o.number} is now ${status}.`, "#/orders");
  },
  adminOrderStatus(admin, orderId, status) {
    this._requireRole(admin, "admin");
    return DB.tx(() => { const o = DB.get("orders", orderId); if (!o) throw new Error("Order not found."); if (o.status === "cancelled") throw new Error("Order is cancelled."); this._setOrderStatus(o, status); });
  },

  claimOffer(farmer, offerId) {
    this._requireRole(farmer, "farmer");
    return DB.tx(() => {
      const o = DB.get("company_offers", offerId);
      if (!o || !o.is_active) throw new Error("Offer not available.");
      if (new Date(o.valid_until) < new Date()) throw new Error("This offer has expired.");
      if (DB.all("vouchers").some((v) => v.farmer_id === farmer.id && v.offer_id === o.id)) throw new Error("You have already claimed this offer.");
      const bal = this.points(farmer.id).balance;
      if (bal < o.points_required) throw new Error(`You need ${o.points_required} points (you have ${bal}).`);
      const v = DB.insert("vouchers", { farmer_id: farmer.id, offer_id: o.id, code: "VCH-" + Math.random().toString(36).slice(2, 8).toUpperCase(), title: o.title, company: o.company_name });
      DB.insert("reward_history", { farmer_id: farmer.id, action_code: "redeem_offer", reference_key: "offer:" + o.id, points: -o.points_required, description: `Redeemed: ${o.title}` });
      this._notify(farmer.id, "reward", "Offer redeemed", `Voucher ${v.code} for “${o.title}” (demo voucher).`, "#/farmer/rewards");
      return v;
    });
  },

  // ================= complaints =================
  submitComplaint(user, f) {
    if (!f.subject || !f.message) throw new Error("Please enter a subject and message.");
    return DB.tx(() => {
      const c = DB.insert("complaints", { user_id: user.id, subject: f.subject, message: f.message, status: "open", admin_response: "" });
      DB.where("users", (u) => u.role === "admin").forEach((a) => this._notify(a.id, "complaint", "New complaint", `${user.full_name}: ${f.subject}`, "#/admin/complaints"));
      return c;
    });
  },
  respondComplaint(admin, id, status, response) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      const c = DB.get("complaints", id);
      if (!c) throw new Error("Complaint not found.");
      DB.update("complaints", id, { status, admin_response: response });
      this._notify(c.user_id, "complaint", `Complaint ${status.replace("_", " ")}`, response || `Your complaint “${c.subject}” is now ${status}.`, "#/support");
    });
  },

  // ================= admin =================
  setUserActive(admin, userId, active) {
    this._requireRole(admin, "admin");
    return DB.tx(() => { const u = DB.get("users", userId); if (u.role === "admin") throw new Error("Admins cannot be deactivated."); u.is_active = active; });
  },
  verifyBuyer(admin, userId, verified) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      const u = DB.get("users", userId);
      u.is_verified = verified;
      if (verified) this._notify(u.id, "verified", "Account verified", "Your buyer account has been verified by AgriConnect AI.", "#/buyer");
    });
  },
  adjustPoints(admin, farmerId, delta, reason) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      const d = Math.trunc(Number(delta));
      if (!d) throw new Error("Enter a non-zero number of points.");
      if (!reason) throw new Error("Please give a reason.");
      if (this.points(farmerId).balance + d < 0) throw new Error("Points balance cannot go below zero.");
      DB.insert("reward_history", { farmer_id: Number(farmerId), action_code: "admin_adjustment", reference_key: "admin:" + Date.now(), points: d, description: "Admin: " + reason });
      this._notify(Number(farmerId), "reward", `${d > 0 ? "+" : ""}${d} reward points`, "Adjusted by admin: " + reason, "#/farmer/rewards");
    });
  },
  saveEquipment(admin, id, f) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      const row = { name: f.name, category: f.category, brand: f.brand, description: f.description, original_price: Number(f.original_price), discounted_price: Number(f.discounted_price), offer: f.offer, max_points: Number(f.max_points || 0), stock: Number(f.stock || 0), icon: f.icon || "🛠️", is_sample: f.is_sample === "on" || f.is_sample === true, is_active: true };
      if (!row.name || !row.brand || !(row.original_price > 0)) throw new Error("Name, brand and price are required.");
      if (row.discounted_price > row.original_price) throw new Error("Discounted price cannot be higher than the original price.");
      if (row.stock < 0 || row.max_points < 0) throw new Error("Stock and points cannot be negative.");
      return id ? DB.update("equipment", id, row) : DB.insert("equipment", row);
    });
  },
  saveOffer(admin, f) {
    this._requireRole(admin, "admin");
    return DB.tx(() => {
      if (!f.company_name || !f.title || !f.valid_until) throw new Error("Company, title and validity are required.");
      return DB.insert("company_offers", { company_name: f.company_name, title: f.title, description: f.description, discount_text: f.discount_text, points_required: Number(f.points_required || 0), valid_until: f.valid_until, is_sample: f.is_sample === "on", is_active: true });
    });
  },
};
