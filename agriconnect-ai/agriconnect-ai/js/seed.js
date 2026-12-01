/* =========================================================
   seed.js — demo data created the first time the app opens
   (and again when Admin clicks "Reset demo data").
   Every equipment product, offer and account here is SAMPLE data.
   ========================================================= */
const DEMO_ACCOUNTS = [
  { role: "farmer", label: "Farmer – Ravi Kumar",          login: "9000000001", password: "Farmer@123" },
  { role: "farmer", label: "Farmer – Lakshmi Devi",        login: "9000000004", password: "Farmer@123" },
  { role: "buyer",  label: "Buyer – FreshMart Retail",     login: "9000000002", password: "Buyer@123" },
  { role: "buyer",  label: "Buyer – Green Valley Wholesale", login: "9000000003", password: "Buyer@123" },
  { role: "buyer",  label: "Buyer – Kaveri Foods Pvt Ltd", login: "9000000005", password: "Buyer@123" },
  { role: "admin",  label: "Admin",                         login: "admin@agriconnect.demo", password: "Admin@123" },
];

const Seed = {
  create() {
    const now = Date.now();
    const H = 3600 * 1000;
    const iso = (ms) => new Date(ms).toISOString();
    const day = (offset) => new Date(now + offset * 24 * H).toISOString().slice(0, 10);

    const d = { version: 1, seq: {} };
    DB.TABLES.forEach((t) => { d[t] = []; d.seq[t] = 0; });
    const ins = (table, row, createdMs) => {
      d.seq[table] += 1;
      const rec = { id: d.seq[table], created_at: iso(createdMs ?? now), ...row };
      d[table].push(rec);
      return rec;
    };
    const pw = (p) => { const salt = Auth.makeSalt(); return { salt, password_hash: Auth.hash(p, salt) }; };

    // ---------- Users ----------
    const admin = ins("users", { role: "admin", full_name: "Platform Admin", email: "admin@agriconnect.demo", mobile: "9000000000", ...pw("Admin@123"), preferred_language: "en", is_active: true, is_mobile_verified: true }, now - 40 * 24 * H);
    const ravi = ins("users", { role: "farmer", full_name: "Ravi Kumar", email: "ravi@example.com", mobile: "9000000001", ...pw("Farmer@123"), preferred_language: "kn", is_active: true, is_mobile_verified: true, village: "Mulbagal", district: "Kolar", state: "Karnataka", farming_location: "Survey No. 42, Mulbagal", crops_grown: "Tomato, Onion, Maize" }, now - 30 * 24 * H);
    const lakshmi = ins("users", { role: "farmer", full_name: "Lakshmi Devi", email: "lakshmi@example.com", mobile: "9000000004", ...pw("Farmer@123"), preferred_language: "hi", is_active: true, is_mobile_verified: true, village: "Srirangapatna", district: "Mandya", state: "Karnataka", farming_location: "Near KRS road", crops_grown: "Rice, Sugarcane" }, now - 25 * 24 * H);
    const fresh = ins("users", { role: "buyer", full_name: "FreshMart Retail", company_name: "FreshMart Retail", email: "buy@freshmart.example", mobile: "9000000002", ...pw("Buyer@123"), preferred_language: "en", is_active: true, is_mobile_verified: true, buyer_category: "retailer", business_location: "Bengaluru, Karnataka", is_verified: true, wallet_balance: 0 }, now - 28 * 24 * H);
    const green = ins("users", { role: "buyer", full_name: "Green Valley Wholesale", company_name: "Green Valley Wholesale", email: "orders@greenvalley.example", mobile: "9000000003", ...pw("Buyer@123"), preferred_language: "en", is_active: true, is_mobile_verified: true, buyer_category: "wholesaler", business_location: "Hosur, Tamil Nadu", is_verified: true, wallet_balance: 0 }, now - 27 * 24 * H);
    const kaveri = ins("users", { role: "buyer", full_name: "Kaveri Foods Pvt Ltd", company_name: "Kaveri Foods Pvt Ltd", email: "procure@kaveri.example", mobile: "9000000005", ...pw("Buyer@123"), preferred_language: "en", is_active: true, is_mobile_verified: true, buyer_category: "company", business_location: "Mysuru, Karnataka", is_verified: false, wallet_balance: 0 }, now - 20 * 24 * H);

    // ---------- Wallet funding (simulated) ----------
    const fund = (buyer, amount, ms) => {
      buyer.wallet_balance += amount;
      ins("wallet_transactions", { buyer_id: buyer.id, reference: "DEMO-" + (100000 + d.seq.wallet_transactions + 1), type: "deposit", status: "success", amount, balance_after: buyer.wallet_balance, method: "Demo UPI", description: "Added test funds (simulated)" }, ms);
    };
    fund(fresh, 50000, now - 20 * 24 * H);
    fund(green, 40000, now - 19 * 24 * H);
    fund(kaveri, 25000, now - 10 * 24 * H);

    // ---------- Rewards ----------
    const reward = (farmer, code, ref, ms) => ins("reward_history", { farmer_id: farmer.id, action_code: code, reference_key: ref, points: REWARD_RULES[code].points, description: REWARD_RULES[code].label }, ms);
    [ravi, lakshmi].forEach((f) => { reward(f, "registration", "once", now - 25 * 24 * H); reward(f, "profile_complete", "once", now - 25 * 24 * H); });

    // ---------- Products ----------
    const product = (farmer, p, createdMs) => {
      const row = ins("products", { farmer_id: farmer.id, village: farmer.village, district: farmer.district, state: farmer.state, image: "", status: "active", ...p }, createdMs);
      reward(farmer, "product_listed", "product:" + row.id, createdMs);
      return row;
    };
    const bid = (product, buyer, amount, qty, delivery, ms, status = "active") => {
      const b = ins("bids", { product_id: product.id, buyer_id: buyer.id, amount, quantity: qty, delivery, status, updated_at: iso(ms) }, ms);
      ins("bid_history", { bid_id: b.id, product_id: product.id, buyer_id: buyer.id, amount, quantity: qty, action: "placed" }, ms);
      return b;
    };

    // Sold earlier (gives history + charts)
    const soldOnion = product(ravi, { crop_name: "Onion", category: "vegetables", quantity: 20, unit: "quintal", quality: "standard", harvest_date: day(-18), expected_price: 2300, min_price: 2000, description: "Well-dried red onions, medium size, stored in a ventilated shed.", status: "sold", auction_end_at: iso(now - 12 * 24 * H) }, now - 15 * 24 * H);
    const b1 = bid(soldOnion, green, 2250, 20, "Pickup from farm within 3 days", now - 14 * 24 * H, "rejected");
    const b2 = bid(soldOnion, fresh, 2400, 20, "Deliver to Bengaluru warehouse", now - 13 * 24 * H, "accepted");
    ins("bid_history", { bid_id: b2.id, product_id: soldOnion.id, buyer_id: fresh.id, amount: 2400, quantity: 20, action: "accepted" }, now - 12 * 24 * H);
    const t1 = ins("transactions", { code: "TXN-" + day(-12).replace(/-/g, "") + "-0001", product_id: soldOnion.id, bid_id: b2.id, farmer_id: ravi.id, buyer_id: fresh.id, crop_name: "Onion", quantity: 20, unit: "quintal", price_per_unit: 2400, total_amount: 48000, status: "completed", completed_at: iso(now - 12 * 24 * H) }, now - 12 * 24 * H);
    fresh.wallet_balance -= 48000;
    ins("wallet_transactions", { buyer_id: fresh.id, reference: "DEMO-" + (100000 + d.seq.wallet_transactions + 1), type: "payment", status: "success", amount: 48000, balance_after: fresh.wallet_balance, method: "Wallet", description: "Payment for " + t1.code, transaction_id: t1.id }, now - 12 * 24 * H);
    fund(fresh, 40000, now - 11 * 24 * H);
    reward(ravi, "transaction_completed", "txn:" + t1.id, now - 12 * 24 * H);

    const soldRice = product(lakshmi, { crop_name: "Rice", category: "cereals", quantity: 5, unit: "tonne", quality: "premium", harvest_date: day(-30), expected_price: 32000, min_price: 29000, description: "Sona Masuri paddy, cleaned and dried to 13% moisture.", status: "sold", auction_end_at: iso(now - 6 * 24 * H) }, now - 9 * 24 * H);
    const b3 = bid(soldRice, kaveri, 31500, 5, "Truck pickup, we arrange transport", now - 8 * 24 * H, "accepted");
    ins("bid_history", { bid_id: b3.id, product_id: soldRice.id, buyer_id: kaveri.id, amount: 31500, quantity: 5, action: "accepted" }, now - 6 * 24 * H);
    const t2 = ins("transactions", { code: "TXN-" + day(-6).replace(/-/g, "") + "-0002", product_id: soldRice.id, bid_id: b3.id, farmer_id: lakshmi.id, buyer_id: kaveri.id, crop_name: "Rice", quantity: 5, unit: "tonne", price_per_unit: 31500, total_amount: 157500, status: "pending_payment" }, now - 6 * 24 * H);

    // Active listings with live bids
    const tomato = product(ravi, { crop_name: "Tomato", category: "vegetables", quantity: 500, unit: "kg", quality: "premium", harvest_date: day(-1), expected_price: 24, min_price: 20, description: "Firm, red, hybrid tomatoes harvested yesterday. Packed in 25 kg crates.", auction_end_at: iso(now + 26 * H) }, now - 5 * H);
    bid(tomato, green, 21.5, 500, "Pickup from farm", now - 4 * H);
    bid(tomato, fresh, 22.75, 300, "Deliver to Bengaluru by Friday", now - 2 * H);

    const maize = product(ravi, { crop_name: "Maize", category: "cereals", quantity: 8, unit: "tonne", quality: "standard", harvest_date: day(-10), expected_price: 2200, min_price: 1950, description: "Yellow maize, sun dried, suitable for poultry feed.", auction_end_at: iso(now + 70 * H) }, now - 20 * H);
    bid(maize, kaveri, 2010, 8, "Bulk pickup", now - 10 * H);

    product(lakshmi, { crop_name: "Sugarcane", category: "cash_crops", quantity: 40, unit: "tonne", quality: "standard", harvest_date: day(3), expected_price: 3600, min_price: 3300, description: "Ready for harvest this week. Buyer to arrange cutting crew.", auction_end_at: iso(now + 140 * H) }, now - 30 * H);
    const potato = product(lakshmi, { crop_name: "Potato", category: "vegetables", quantity: 30, unit: "quintal", quality: "premium", harvest_date: day(-4), expected_price: 1500, min_price: 1300, description: "Clean, medium-large potatoes from cold storage.", auction_end_at: iso(now + 48 * H) }, now - 8 * H);
    bid(potato, fresh, 1350, 30, "Deliver to Bengaluru", now - 6 * H);
    bid(potato, green, 1420, 15, "Pickup", now - 3 * H);

    // ---------- Equipment marketplace (SAMPLE products) ----------
    const eq = (e) => ins("equipment", { is_sample: true, is_active: true, ...e });
    eq({ name: "Hybrid Tomato Seeds (10 g)", category: "seeds", brand: "SampleSeeds Co.", description: "High-yield hybrid suitable for kharif and rabi seasons. Good disease tolerance.", original_price: 850, discounted_price: 690, offer: "19% off this month", max_points: 100, stock: 120, icon: "🌱" });
    eq({ name: "Paddy Seeds – Sona Masuri (25 kg)", category: "seeds", brand: "GreenGrow Seeds", description: "Certified paddy seeds with high germination rate.", original_price: 1800, discounted_price: 1590, offer: "Free seed treatment", max_points: 150, stock: 60, icon: "🌾" });
    eq({ name: "Organic Vermicompost (50 kg)", category: "fertilizers", brand: "EarthRich", description: "Improves soil structure and water retention.", original_price: 600, discounted_price: 520, offer: "Buy 5 get 1 free", max_points: 50, stock: 200, icon: "🪱" });
    eq({ name: "NPK 19:19:19 Water Soluble (1 kg)", category: "fertilizers", brand: "NutriFarm", description: "Balanced nutrition for foliar spray and drip.", original_price: 320, discounted_price: 275, offer: "", max_points: 30, stock: 300, icon: "🧪" });
    eq({ name: "Steel Garden Hoe", category: "tools", brand: "KisanTools", description: "Forged steel blade with wooden handle.", original_price: 450, discounted_price: 380, offer: "", max_points: 40, stock: 80, icon: "⛏️" });
    eq({ name: "Pruning Secateurs", category: "tools", brand: "KisanTools", description: "Sharp bypass blades for vegetables and orchards.", original_price: 650, discounted_price: 499, offer: "23% off", max_points: 60, stock: 75, icon: "✂️" });
    eq({ name: "Drip Irrigation Kit (1 acre)", category: "irrigation", brand: "AquaDrip", description: "Complete kit with laterals, drippers, filter and fittings. Saves water and fertilizer.", original_price: 18500, discounted_price: 15900, offer: "Free installation guide", max_points: 1000, stock: 15, icon: "💧" });
    eq({ name: "Sprinkler Set (10 heads)", category: "irrigation", brand: "AquaDrip", description: "Rotating sprinklers for even water coverage.", original_price: 5200, discounted_price: 4600, offer: "", max_points: 400, stock: 25, icon: "🚿" });
    eq({ name: "Mini Power Tiller 7 HP", category: "machinery", brand: "FieldPro", description: "Petrol power tiller for small farms and inter-cultivation.", original_price: 62000, discounted_price: 56500, offer: "Company-sponsored ₹2,000 extra off", max_points: 2500, stock: 5, icon: "🚜" });
    eq({ name: "Battery Knapsack Sprayer 16 L", category: "sprayers", brand: "SprayWell", description: "Rechargeable, lightweight sprayer with adjustable nozzle.", original_price: 4200, discounted_price: 3450, offer: "18% off", max_points: 300, stock: 40, icon: "🧴" });
    eq({ name: "Manual Sprayer 8 L", category: "sprayers", brand: "SprayWell", description: "Simple, durable hand pump sprayer.", original_price: 1100, discounted_price: 950, offer: "", max_points: 80, stock: 90, icon: "🧴" });
    eq({ name: "Paddy Sickle Set (3 pcs)", category: "harvesting", brand: "KisanTools", description: "Serrated sickles for paddy and wheat harvesting.", original_price: 540, discounted_price: 450, offer: "", max_points: 40, stock: 110, icon: "🌙" });

    ins("company_offers", { company_name: "AquaDrip", title: "₹1,500 off drip irrigation kits", description: "Voucher for any AquaDrip irrigation kit.", discount_text: "₹1,500 voucher", points_required: 250, valid_until: day(60), is_sample: true, is_active: true });
    ins("company_offers", { company_name: "SampleSeeds Co.", title: "Free 10 g seed pack", description: "Redeem for a free hybrid vegetable seed pack.", discount_text: "Free seed pack", points_required: 120, valid_until: day(45), is_sample: true, is_active: true });
    ins("company_offers", { company_name: "FieldPro", title: "Free tiller servicing", description: "One free servicing visit for FieldPro machinery.", discount_text: "Free service", points_required: 400, valid_until: day(90), is_sample: true, is_active: true });

    // ---------- Notifications ----------
    const note = (u, type, title, message, link, ms) => ins("notifications", { user_id: u.id, type, title, message, link, is_read: false }, ms);
    note(ravi, "bid_new", "New bid on your Tomato", "FreshMart Retail bid ₹22.75/kg for 300 kg.", "#/product/" + tomato.id, now - 2 * H);
    note(lakshmi, "bid_new", "New bid on your Potato", "Green Valley Wholesale bid ₹1,420/quintal.", "#/product/" + potato.id, now - 3 * H);
    note(kaveri, "payment_due", "Payment pending", `Your bid for Rice was accepted. Pay ${t2.code} from your wallet.`, "#/buyer/purchases", now - 6 * 24 * H);
    note(green, "bid_outbid", "You've been outbid", "FreshMart Retail placed a higher bid on Tomato.", "#/product/" + tomato.id, now - 2 * H);

    ins("complaints", { user_id: green.id, subject: "Delivery date clarification", message: "Can farmers mention exact pickup timings in listings?", status: "open", admin_response: "" }, now - 2 * 24 * H);

    return d;
  },
};
