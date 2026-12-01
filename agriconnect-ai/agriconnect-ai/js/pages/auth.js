/* Login, registration (farmer / buyer) with demo OTP, admin login, profile */
function demoLoginList(roles) {
  return `<div class="demo-logins">${DEMO_ACCOUNTS.filter((a) => roles.includes(a.role)).map((a) =>
    `<button type="button" data-demo="${a.login}" data-pw="${a.password}"><span><b>${UI.esc(a.label)}</b><br><span class="muted small">${a.login} · ${a.password}</span></span><span>→</span></button>`).join("")}</div>`;
}

Pages.login = {
  render(ctx) {
    if (ctx.user) { setTimeout(() => App.go(Auth.home(ctx.user))); return ""; }
    return `<div class="container auth-wrap"><div class="grid g2" style="align-items:start">
      <div class="card">
        <h1 style="font-size:1.9rem">${t("login")}</h1>
        <p class="muted">Farmers and buyers log in here.</p>
        <div class="form-error" id="err"></div>
        <form id="login-form" class="stack" novalidate>
          <label class="field"><span class="req">Mobile number or email</span><input type="text" name="identifier" autocomplete="username" required></label>
          <label class="field"><span class="req">Password</span><input type="password" name="password" autocomplete="current-password" required></label>
          <button class="btn btn-primary btn-block btn-lg" type="submit">${t("login")}</button>
        </form>
        <p class="small muted mt">New here? <a href="#/register?role=farmer">Register as farmer (free)</a> · <a href="#/register?role=buyer">Register as buyer</a></p>
      </div>
      <div class="card card-flat" style="background:var(--green-50)">
        <h3>Demo accounts</h3>
        <p class="small muted">Click one to log in instantly. Open more browser tabs and log in as different buyers to test live competitive bidding.</p>
        ${demoLoginList(["farmer", "buyer"])}
      </div>
    </div></div>`;
  },
  mount(root) {
    const form = root.querySelector("#login-form"), err = root.querySelector("#err");
    const doLogin = (id, pw) => {
      try { const u = Auth.login(id, pw); UI.toast(`Welcome, ${u.full_name}!`); App.go(Auth.home(u)); }
      catch (e) { err.textContent = e.message; }
    };
    if (!form) return;
    form.onsubmit = (e) => { e.preventDefault(); const f = UI.formData(form); if (!f.identifier || !f.password) { err.textContent = "Please enter your mobile/email and password."; return; } doLogin(f.identifier, f.password); };
    root.querySelectorAll("[data-demo]").forEach((b) => (b.onclick = () => doLogin(b.dataset.demo, b.dataset.pw)));
  },
};

Pages.adminLogin = {
  render(ctx) {
    if (ctx.user?.role === "admin") { setTimeout(() => App.go("#/admin")); return ""; }
    return `<div class="container auth-wrap narrow"><div class="card">
      <h1 style="font-size:1.8rem">🛡️ Admin login</h1>
      <p class="muted">For platform administrators only.</p>
      <div class="form-error" id="err"></div>
      <form id="admin-form" class="stack">
        <label class="field"><span class="req">Email or mobile</span><input type="text" name="identifier" required></label>
        <label class="field"><span class="req">Password</span><input type="password" name="password" required></label>
        <button class="btn btn-primary btn-block" type="submit">Log in as admin</button>
      </form>
      <div class="hint mt">Demo admin: <b>admin@agriconnect.demo</b> / <b>Admin@123</b> <button class="btn btn-ghost btn-sm" data-demo="admin@agriconnect.demo" data-pw="Admin@123">Use it</button></div>
    </div></div>`;
  },
  mount(root) {
    const form = root.querySelector("#admin-form"), err = root.querySelector("#err");
    if (!form) return;
    const go = (id, pw) => { try { Auth.login(id, pw, { adminOnly: true }); UI.toast("Welcome, admin."); App.go("#/admin"); } catch (e) { err.textContent = e.message; } };
    form.onsubmit = (e) => { e.preventDefault(); const f = UI.formData(form); go(f.identifier, f.password); };
    root.querySelector("[data-demo]").onclick = (e) => go(e.target.dataset.demo, e.target.dataset.pw);
  },
};

Pages.register = {
  render(ctx) {
    if (ctx.user) { setTimeout(() => App.go(Auth.home(ctx.user))); return ""; }
    const role = ctx.query.role === "buyer" ? "buyer" : "farmer";
    const langOpts = LANGUAGES.filter((l) => l.available).map((l) => ({ value: l.code, label: l.native }));
    const farmerFields = `
      <label class="field"><span class="req">Village</span><input type="text" name="village" required></label>
      <label class="field"><span class="req">District</span><input type="text" name="district" required></label>
      <label class="field"><span class="req">State</span>${UI.select("state", [{ value: "", label: "Select state" }, ...INDIAN_STATES], "Karnataka")}</label>
      <label class="field"><span>Farming location <small>(survey no. / landmark)</small></span><input type="text" name="farming_location"></label>
      <label class="field full"><span class="req">Types of crops grown</span><input type="text" name="crops_grown" placeholder="e.g. Tomato, Onion, Rice" required></label>`;
    const buyerFields = `
      <label class="field"><span class="req">Buyer category</span>${UI.select("buyer_category", BUYER_CATEGORIES, "retailer")}</label>
      <label class="field"><span class="req">Business location</span><input type="text" name="business_location" placeholder="City, State" required></label>`;
    return `<div class="container auth-wrap"><div class="card">
      <h1 style="font-size:1.9rem">Create your account</h1>
      <div class="role-switch"><a href="#/register?role=farmer" class="${role === "farmer" ? "active" : ""}">👨‍🌾 I am a Farmer</a><a href="#/register?role=buyer" class="${role === "buyer" ? "active" : ""}">🏪 I am a Buyer</a></div>
      ${role === "farmer" ? `<div class="hint" style="margin-bottom:16px">✅ Registration is <b>completely free</b> for farmers. No charges and no subscription. You get <b>+${REWARD_RULES.registration.points} reward points</b> on joining.</div>`
        : `<div class="hint hint-gold" style="margin-bottom:16px">Buyers get a <b>demo prepaid wallet</b>. Adding funds is optional until you buy, and all money is simulated.</div>`}
      <div class="form-error" id="err"></div>
      <form id="reg-form" class="form-grid" novalidate>
        <label class="field ${role === "buyer" ? "full" : ""}"><span class="req">${role === "farmer" ? "Full name" : "Buyer / company name"}</span><input type="text" name="full_name" required></label>
        <label class="field"><span class="req">Mobile number</span><input type="tel" name="mobile" maxlength="10" inputmode="numeric" placeholder="10 digits" required></label>
        <label class="field"><span class="req">Email</span><input type="email" name="email" required></label>
        <label class="field"><span>Preferred language</span>${UI.select("preferred_language", langOpts, I18N.lang)}</label>
        <label class="field"><span class="req">Password</span><input type="password" name="password" autocomplete="new-password" required><small>At least 8 characters with letters and numbers</small></label>
        <label class="field"><span class="req">Confirm password</span><input type="password" name="confirm_password" autocomplete="new-password" required></label>
        ${role === "farmer" ? farmerFields : buyerFields}
        <input type="hidden" name="role" value="${role}">
        <div class="full"><button class="btn btn-primary btn-lg btn-block" type="submit">Continue · verify mobile with OTP</button></div>
      </form>
      <p class="small muted mt">Already registered? <a href="#/login">Log in</a></p>
    </div></div>`;
  },
  mount(root, ctx) {
    const form = root.querySelector("#reg-form"), err = root.querySelector("#err");
    if (!form) return;
    const role = ctx.query.role === "buyer" ? "buyer" : "farmer";
    form.onsubmit = (e) => {
      e.preventDefault();
      const f = UI.formData(form);
      const problem = Auth.checkRegistration(role, f);
      if (problem) { err.textContent = problem; err.scrollIntoView({ block: "center" }); return; }
      err.textContent = "";
      const code = Auth.startOtp(f.mobile, "register");
      UI.modal("Verify your mobile number", `
        <p>We sent a 6-digit OTP to <b>${UI.esc(f.mobile)}</b>.</p>
        <div class="hint hint-gold" style="margin-bottom:14px">📱 <b>Demo mode:</b> SMS is not configured, so your OTP is shown here: <b style="font-size:1.2rem;letter-spacing:.15em">${code}</b></div>
        <div class="form-error" id="otp-err"></div>
        <form id="otp-form"><input class="otp-input" name="otp" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="••••••" required>
        <div class="form-actions"><button type="button" class="btn btn-ghost" id="resend">Resend OTP</button><button class="btn btn-primary" type="submit">Verify & create account</button></div></form>`,
        (m, close) => {
          m.querySelector("#resend").onclick = () => { const c = Auth.startOtp(f.mobile, "register"); m.querySelector(".hint b:last-child").textContent = c; UI.toast("New demo OTP generated."); };
          m.querySelector("#otp-form").onsubmit = (ev) => {
            ev.preventDefault();
            const e2 = Auth.verifyOtp(f.mobile, m.querySelector("[name=otp]").value);
            if (e2) { m.querySelector("#otp-err").textContent = e2; return; }
            try {
              const user = Auth.register(role, f);
              Auth.setSession(user.id);
              I18N.set(user.preferred_language, false);
              close();
              UI.toast(role === "farmer" ? `Welcome ${user.full_name}! +${REWARD_RULES.registration.points} reward points added.` : `Welcome ${user.full_name}! Your demo wallet is ready.`);
              App.go(Auth.home(user));
            } catch (e3) { m.querySelector("#otp-err").textContent = e3.message; }
          };
        });
    };
  },
};

Pages.profile = {
  roles: ["farmer", "buyer", "admin"],
  render(ctx) { return `<div class="container" style="max-width:860px;padding:26px 16px 40px"><div class="page-title"><h1>${t("profile")}</h1></div>${this.form(ctx.user)}</div>`; },
  form(u) {
    const langOpts = LANGUAGES.filter((l) => l.available).map((l) => ({ value: l.code, label: l.native }));
    return `<div class="card">
      <div class="row" style="margin-bottom:14px"><span class="badge badge-ok">${u.role.toUpperCase()}</span><span class="muted small">Mobile ${UI.esc(u.mobile)} ${u.is_mobile_verified ? "✓ verified" : ""} · Member since ${UI.date(u.created_at)}</span>${u.role === "buyer" ? UI.badge(u.is_verified ? "verified" : "unverified") : ""}</div>
      <div class="form-error" id="perr"></div>
      <form id="profile-form" class="form-grid">
        <label class="field"><span class="req">${u.role === "buyer" ? "Buyer / company name" : "Full name"}</span><input type="text" name="full_name" value="${UI.esc(u.full_name)}" required></label>
        <label class="field"><span class="req">Email</span><input type="email" name="email" value="${UI.esc(u.email)}" required></label>
        <label class="field"><span>Preferred language</span>${UI.select("preferred_language", langOpts, u.preferred_language)}</label>
        ${u.role === "farmer" ? `
          <label class="field"><span>Village</span><input type="text" name="village" value="${UI.esc(u.village)}"></label>
          <label class="field"><span>District</span><input type="text" name="district" value="${UI.esc(u.district)}"></label>
          <label class="field"><span>State</span>${UI.select("state", INDIAN_STATES, u.state)}</label>
          <label class="field"><span>Farming location</span><input type="text" name="farming_location" value="${UI.esc(u.farming_location)}"></label>
          <label class="field full"><span>Crops grown</span><input type="text" name="crops_grown" value="${UI.esc(u.crops_grown)}"></label>` : ""}
        ${u.role === "buyer" ? `
          <label class="field"><span>Buyer category</span>${UI.select("buyer_category", BUYER_CATEGORIES, u.buyer_category)}</label>
          <label class="field"><span>Business location</span><input type="text" name="business_location" value="${UI.esc(u.business_location)}"></label>` : ""}
        <div class="full"><h3 class="mt">Change password <span class="small muted">(optional)</span></h3></div>
        <label class="field"><span>Current password</span><input type="password" name="current_password" autocomplete="current-password"></label>
        <label class="field"><span>New password</span><input type="password" name="new_password" autocomplete="new-password"></label>
        <div class="full form-actions"><button class="btn btn-primary" type="submit">${t("save")}</button></div>
      </form>
      ${u.role === "farmer" ? `<p class="small muted mb0">Complete every farm detail to earn +${REWARD_RULES.profile_complete.points} points (once).</p>` : ""}
    </div>`;
  },
  mount(root, ctx) {
    const form = root.querySelector("#profile-form");
    form.onsubmit = (e) => {
      e.preventDefault();
      const f = UI.formData(form);
      try {
        Svc.updateProfile(ctx.user, f);
        I18N.set(f.preferred_language, false);
        UI.toast("Profile saved.");
        App.render(false);
      } catch (er) { root.querySelector("#perr").textContent = er.message; }
    };
  },
};
