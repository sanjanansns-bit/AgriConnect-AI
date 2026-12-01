/* AgriBot chat page with voice input (speech-to-text) and read-aloud (text-to-speech) */
Pages.assistant = {
  history: [], // {role:'user'|'assistant', content, lang}
  lang: null,
  recognizer: null,

  render(ctx) {
    const u = ctx.user;
    this.lang = I18N.lang; // AgriBot always follows the language chosen anywhere on the site
    if (!this.history.length) this.history.push({ role: "assistant", content: Bot.answer("hello", this.lang, u), lang: this.lang });
    let hasKey = false;
    try { hasKey = !!sessionStorage.getItem("agri_llm_key"); } catch (e) {}
    return `<div class="container"><div class="chat-shell">
      <div class="card chat-box">
        <div class="chat-head">
          <div><b style="font-family:var(--font-display);font-size:1.15rem;color:var(--green-900)">🤖 ${t("bot_title")}</b>
            <div class="small muted">${hasKey ? "Mode: LLM + your platform data" : "Mode: built-in assistant (works offline) + your platform data"}</div></div>
          <label class="row small"><span>${t("language")}</span>
            <select id="bot-lang" class="lang-select">${LANGUAGES.filter((l) => l.available).map((l) => `<option value="${l.code}" ${l.code === this.lang ? "selected" : ""}>${l.native}</option>`).join("")}</select></label>
        </div>
        <div class="chat-log" id="chat-log" aria-live="polite">${this.history.map((m) => this.bubble(m)).join("")}</div>
        <div id="voice-status" class="small" style="padding:0 14px;color:var(--danger)"></div>
        <form class="chat-input" id="chat-form">
          <button type="button" class="round-btn" id="mic" title="Speak your question" aria-label="Voice input">🎤</button>
          <input type="text" id="chat-text" placeholder="${t("bot_placeholder")}" autocomplete="off" aria-label="Question">
          <button type="submit" class="round-btn primary" aria-label="Send">➤</button>
        </form>
      </div>
      <aside class="stack">
        <div class="card"><h3>Suggested questions</h3><div class="chips" id="suggest">${Bot.suggestions(this.lang, u?.role).map((s) => `<button class="chip" type="button">${UI.esc(s)}</button>`).join("")}</div></div>
        <div class="card"><h3>Voice</h3>
          <p class="small mb0">🎤 Voice input: ${Voice.canListen() ? "<b style='color:var(--success)'>supported</b>" : "<b style='color:var(--danger)'>not supported in this browser</b>. Use Chrome or Edge, or type instead."}</p>
          <p class="small">🔊 Read aloud: ${Voice.canSpeak() ? "<b style='color:var(--success)'>supported</b>" : "<b style='color:var(--danger)'>not supported</b>"}</p>
          <label class="check small"><input type="checkbox" id="auto-speak" ${this.autoSpeak ? "checked" : ""}> Read every answer aloud</label>
          <p class="small muted mt mb0">Voice works best online in Chrome. Kannada/Hindi read-aloud needs a matching voice on your device.</p></div>
        ${!u ? `<div class="hint">Log in as a farmer to ask about <b>your</b> bids and reward points. <a href="#/login">Log in</a></div>` : ""}
        <details class="card"><summary style="cursor:pointer;font-weight:600">⚙️ Optional: connect an LLM</summary>
          <p class="small muted mt">AgriBot already works without this. To use a real LLM (Anthropic Claude), paste an API key. It is stored only in this tab and sent only to the LLM provider. Never put keys in code or GitHub.</p>
          <form id="llm-form" class="stack"><input type="password" name="key" placeholder="${hasKey ? "Key saved for this tab" : "API key"}" autocomplete="off"><input type="text" name="model" placeholder="Model (default ${LLM_DEFAULT_MODEL})">
          <div class="row"><button class="btn btn-primary btn-sm" type="submit">Save</button>${hasKey ? `<button class="btn btn-ghost btn-sm" type="button" id="llm-clear">Remove key</button>` : ""}</div></form>
        </details>
      </aside>
    </div></div>`;
  },

  bubble(m) {
    if (m.typing) return `<div class="msg bot"><span class="typing"><span></span><span></span><span></span></span></div>`;
    const idx = this.history.indexOf(m);
    return `<div class="msg ${m.role === "user" ? "user" : "bot"}">${UI.esc(m.content)}${m.role === "assistant" ? `<div class="meta">${m.source ? `<span>${m.source}</span>` : ""}<button type="button" data-speak="${idx}" aria-label="Read aloud">🔊 Listen</button></div>` : ""}</div>`;
  },

  async send(root, text, ctx) {
    text = text.trim();
    if (!text) return;
    const log = root.querySelector("#chat-log");
    const u = Auth.current();
    this.history.push({ role: "user", content: text, lang: this.lang });
    const typing = { typing: true };
    this.history.push(typing);
    log.innerHTML = this.history.map((m) => this.bubble(m)).join("");
    log.scrollTop = log.scrollHeight;
    let reply = null, source = "Built-in assistant";
    try {
      const llmHistory = this.history.filter((m) => !m.typing && m.content).slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
      while (llmHistory.length && llmHistory[0].role !== "user") llmHistory.shift();
      reply = await Bot.askLLM(text, this.lang, u, llmHistory);
      if (reply) source = "LLM";
    } catch (e) { source = "Built-in assistant (LLM unavailable)"; }
    if (!reply) { await new Promise((r) => setTimeout(r, 450)); reply = Bot.answer(text, this.lang, u); }
    this.history.splice(this.history.indexOf(typing), 1);
    const msg = { role: "assistant", content: reply, lang: this.lang, source };
    this.history.push(msg);
    if (u?.role === "farmer") { try { DB.tx(() => Svc._award(u.id, "agribot_used", "day:" + new Date().toISOString().slice(0, 10))); } catch (e) {} }
    const logNow = document.getElementById("chat-log");
    if (logNow) { logNow.innerHTML = this.history.map((m) => this.bubble(m)).join(""); logNow.scrollTop = logNow.scrollHeight; this.bindSpeak(document.getElementById("app")); }
    if (this.autoSpeak) Voice.speak(reply, this.lang);
  },

  bindSpeak(root) {
    root.querySelectorAll("[data-speak]").forEach((b) => (b.onclick = () => { const m = this.history[b.dataset.speak]; if (m) Voice.speak(m.content, m.lang); }));
  },

  mount(root, ctx) {
    const form = root.querySelector("#chat-form"), input = root.querySelector("#chat-text"), mic = root.querySelector("#mic"), status = root.querySelector("#voice-status");
    const log = root.querySelector("#chat-log");
    log.scrollTop = log.scrollHeight;
    form.onsubmit = (e) => { e.preventDefault(); const v = input.value; input.value = ""; this.send(root, v, ctx); };
    root.querySelectorAll("#suggest .chip").forEach((c) => (c.onclick = () => this.send(root, c.textContent, ctx)));
    root.querySelector("#bot-lang").onchange = (e) => { this.lang = e.target.value; I18N.set(this.lang); App.render(false); };
    root.querySelector("#auto-speak").onchange = (e) => { this.autoSpeak = e.target.checked; };
    this.bindSpeak(root);
    mic.onclick = () => {
      if (this.recognizer) { this.recognizer.stop(); return; }
      status.textContent = "";
      Voice.stop();
      this.recognizer = Voice.listen(this.lang, {
        onResult: (txt, final) => { input.value = txt; if (final) { this.recognizer && this.recognizer.stop(); } },
        onEnd: () => { mic.classList.remove("recording"); mic.textContent = "🎤"; input.placeholder = t("bot_placeholder"); this.recognizer = null; if (input.value.trim()) { const v = input.value; input.value = ""; this.send(root, v, ctx); } },
        onError: (msg) => { status.textContent = msg; mic.classList.remove("recording"); mic.textContent = "🎤"; this.recognizer = null; },
      });
      if (this.recognizer) { mic.classList.add("recording"); mic.textContent = "⏺"; input.placeholder = t("bot_listening"); }
    };
    const llm = root.querySelector("#llm-form");
    llm.onsubmit = (e) => {
      e.preventDefault();
      const f = UI.formData(llm);
      try { if (f.key) sessionStorage.setItem("agri_llm_key", f.key); if (f.model) sessionStorage.setItem("agri_llm_model", f.model); } catch (er) {}
      UI.toast(f.key ? "LLM key saved for this tab only." : "Settings saved.");
      App.render(false);
    };
    const clr = root.querySelector("#llm-clear");
    if (clr) clr.onclick = () => { try { sessionStorage.removeItem("agri_llm_key"); } catch (e) {} UI.toast("LLM key removed."); App.render(false); };
  },
  live() { /* chat keeps its state; data changes are read on the next question */ },
};
