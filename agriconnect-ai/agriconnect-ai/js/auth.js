/* =========================================================
   auth.js — registration, login, demo OTP, sessions, role checks.
   Each browser TAB has its own login (sessionStorage), so you can be a
   farmer in one tab and two different buyers in two other tabs.
   ========================================================= */
const Auth = {
  SESSION_KEY: "agri_session_user",

  makeSalt() { return Math.random().toString(36).slice(2, 10); },

  // Demo password hashing (FNV-1a, repeated). The full-stack version uses bcrypt.
  hash(password, salt) {
    let h = 0x811c9dc5;
    const s = salt + ":" + password;
    for (let round = 0; round < 500; round++) {
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      h ^= round;
    }
    return h.toString(16).padStart(8, "0");
  },

  validatePassword(p) {
    if (!p || p.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return "Password must contain letters and numbers.";
    return null;
  },
  validateMobile(m) { return /^[6-9]\d{9}$/.test(m) ? null : "Enter a valid 10-digit Indian mobile number."; },
  validateEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? null : "Enter a valid email address."; },

  current() {
    let id;
    try { id = Number(sessionStorage.getItem(this.SESSION_KEY)); } catch (e) { id = Auth._memId; }
    if (!id) return null;
    const u = DB.get("users", id);
    return u && u.is_active ? u : null;
  },
  setSession(id) {
    Auth._memId = id;
    try { id ? sessionStorage.setItem(this.SESSION_KEY, id) : sessionStorage.removeItem(this.SESSION_KEY); } catch (e) {}
  },

  // ---- Demo OTP ----
  startOtp(mobile, purpose) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    Auth._otp = { mobile, purpose, code, expires: Date.now() + 5 * 60 * 1000, attempts: 0 };
    return code; // shown on screen in demo mode instead of being sent by SMS
  },
  verifyOtp(mobile, code) {
    const o = Auth._otp;
    if (!o || o.mobile !== mobile) return "Please request a new OTP.";
    if (Date.now() > o.expires) return "OTP expired. Please request a new one.";
    if (++o.attempts > 5) return "Too many attempts. Request a new OTP.";
    if (o.code !== String(code).trim()) return "Incorrect OTP.";
    Auth._otp = null;
    return null;
  },

  // Checks registration form; returns an error message or null
  checkRegistration(role, f) {
    const required = role === "farmer"
      ? ["full_name", "mobile", "email", "password", "village", "district", "state", "crops_grown"]
      : ["full_name", "mobile", "email", "password", "buyer_category", "business_location"];
    for (const k of required) if (!f[k]) return "Please fill in all required fields.";
    const err = this.validateMobile(f.mobile) || this.validateEmail(f.email) || this.validatePassword(f.password);
    if (err) return err;
    if (f.password !== f.confirm_password) return "Passwords do not match.";
    if (DB.all("users").some((u) => u.mobile === f.mobile)) return "This mobile number is already registered.";
    if (DB.all("users").some((u) => u.email.toLowerCase() === f.email.toLowerCase())) return "This email is already registered.";
    return null;
  },

  register(role, f) {
    return DB.tx(() => {
      const err = this.checkRegistration(role, f);
      if (err) throw new Error(err);
      const salt = this.makeSalt();
      const base = { role, full_name: f.full_name, email: f.email.toLowerCase(), mobile: f.mobile, salt, password_hash: this.hash(f.password, salt), preferred_language: f.preferred_language || I18N.lang, is_active: true, is_mobile_verified: true };
      const extra = role === "farmer"
        ? { village: f.village, district: f.district, state: f.state, farming_location: f.farming_location || "", crops_grown: f.crops_grown }
        : { company_name: f.full_name, buyer_category: f.buyer_category, business_location: f.business_location, is_verified: false, wallet_balance: 0 };
      const user = DB.insert("users", { ...base, ...extra });
      if (role === "farmer") {
        Svc._award(user.id, "registration", "once");
        if (f.farming_location) Svc._award(user.id, "profile_complete", "once");
      }
      Svc._notify(user.id, "welcome", "Welcome to AgriConnect AI!", role === "farmer" ? "Registration is free. List your first crop to start receiving bids." : "Add test funds to your demo wallet and start bidding on fresh produce.", role === "farmer" ? "#/farmer/products" : "#/buyer/wallet");
      return user;
    });
  },

  login(identifier, password, { adminOnly = false } = {}) {
    const id = String(identifier || "").trim().toLowerCase();
    const user = DB.all("users").find((u) => u.mobile === id || u.email.toLowerCase() === id);
    if (!user || user.password_hash !== this.hash(password, user.salt)) throw new Error("Incorrect mobile/email or password.");
    if (!user.is_active) throw new Error("This account has been deactivated by the admin.");
    if (adminOnly && user.role !== "admin") throw new Error("This login is for administrators only.");
    if (!adminOnly && user.role === "admin") throw new Error("Admins please use the Admin login page.");
    this.setSession(user.id);
    if (user.role === "farmer") { try { DB.tx(() => Svc._award(user.id, "daily_login", "day:" + new Date().toISOString().slice(0, 10))); } catch (e) {} }
    if (user.preferred_language) I18N.set(user.preferred_language, false);
    return user;
  },

  logout() { this.setSession(null); },

  home(user) { return user.role === "farmer" ? "#/farmer" : user.role === "buyer" ? "#/buyer" : "#/admin"; },

  // Route guard: returns the user if allowed, otherwise redirects
  require(roles) {
    const u = this.current();
    if (!u) { UI.toast("Please log in first.", "error"); location.hash = "#/login"; return null; }
    if (roles && !roles.includes(u.role)) { UI.toast("You don't have access to that page.", "error"); location.hash = this.home(u); return null; }
    return u;
  },
};
