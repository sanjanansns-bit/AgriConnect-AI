/* =========================================================
   bot.js — AgriBot assistant + voice.
   1) Built-in assistant (always works, no internet needed): detects the
      question type in English / Kannada / Hindi and answers from REAL
      platform data (your listings, bids, points) and the labelled
      sample market dataset.
   2) Optional LLM: if an API key is entered on the AgriBot page, the
      question + your real data are sent to the LLM. On any error it
      falls back to the built-in assistant.
   ========================================================= */
const CROP_WORDS = {
  Tomato:    ["tomato", "tamatar", "ಟೊಮೆಟೊ", "ಟೊಮ್ಯಾಟೊ", "ಟೊಮೇಟೊ", "टमाटर"],
  Onion:     ["onion", "pyaz", "pyaj", "ಈರುಳ್ಳಿ", "ಉಳ್ಳಾಗಡ್ಡಿ", "प्याज", "प्याज़"],
  Rice:      ["rice", "paddy", "chawal", "dhan", "ಅಕ್ಕಿ", "ಭತ್ತ", "चावल", "धान"],
  Wheat:     ["wheat", "gehu", "ಗೋಧಿ", "गेहूं", "गेहूँ", "गेंहू"],
  Cotton:    ["cotton", "kapas", "ಹತ್ತಿ", "कपास"],
  Sugarcane: ["sugarcane", "ganna", "ಕಬ್ಬು", "गन्ना"],
  Potato:    ["potato", "aloo", "ಆಲೂಗಡ್ಡೆ", "ಬಟಾಟೆ", "आलू"],
  Maize:     ["maize", "corn", "makka", "ಮೆಕ್ಕೆಜೋಳ", "ಜೋಳ", "मक्का"],
};
const CROP_LOCAL = {
  kn: { Tomato: "ಟೊಮೆಟೊ", Onion: "ಈರುಳ್ಳಿ", Rice: "ಅಕ್ಕಿ/ಭತ್ತ", Wheat: "ಗೋಧಿ", Cotton: "ಹತ್ತಿ", Sugarcane: "ಕಬ್ಬು", Potato: "ಆಲೂಗಡ್ಡೆ", Maize: "ಮೆಕ್ಕೆಜೋಳ" },
  hi: { Tomato: "टमाटर", Onion: "प्याज़", Rice: "चावल/धान", Wheat: "गेहूँ", Cotton: "कपास", Sugarcane: "गन्ना", Potato: "आलू", Maize: "मक्का" },
};
const INTENTS = [
  ["points",      /point|reward|loyalty|ಅಂಕ|ಪಾಯಿಂಟ್|ಬಹುಮಾನ|पॉइंट|अंक|रिवॉर्ड|इनाम/i],
  ["how_list",    /how.*(list|add|sell|upload).*(crop|product)|list my|add (a )?(crop|product)|ಹೇಗೆ.*(ಪಟ್ಟಿ|ಸೇರಿಸ)|ಪಟ್ಟಿ ಮಾಡ|कैसे.*(सूची|जोड़|लिस्ट)|लिस्ट कैसे/i],
  ["how_bid",     /how.*(bid|auction)|bidding (work|process|procedure)|procedure|ಬಿಡ್ಡಿಂಗ್ ಹೇಗೆ|ಹೇಗೆ ಬಿಡ್|ಹರಾಜು ಹೇಗೆ|बोली कैसे|नीलामी कैसे|बोली प्रक्रिया/i],
  ["compare",     /compare|all (the )?offers|all bids|ಹೋಲಿಸ|ಎಲ್ಲಾ (ಆಫರ್|ಬಿಡ್)|तुलना|सभी (बोलियाँ|ऑफ़र|ऑफर)/i],
  ["highest_bid", /highest|best offer|top bid|which buyer|who (has )?offered|ಅತ್ಯಧಿಕ|ಹೆಚ್ಚಿನ ಬೆಲೆ|ಯಾವ ಖರೀದಿದಾರ|ಹೆಚ್ಚು ಬಿಡ್|सबसे (ऊँची|ऊंची|ज़्यादा|ज्यादा|अधिक)|किस खरीदार|कौन से खरीदार/i],
  ["best_market", /where|which market|suitable|better price|best market|good market|ಎಲ್ಲಿ|ಯಾವ ಮಾರುಕಟ್ಟೆ|ಸೂಕ್ತ|ಉತ್ತಮ ಬೆಲೆ|कहाँ|कहां|कौन सी मंडी|किस मंडी|कौन सा बाज़ार|बेहतर (भाव|दाम|कीमत)|उपयुक्त/i],
  ["sell_advice", /should i (sell|wait)|when (to|should i) sell|forecast|predict|future price|next week|recommend|advice|ಮಾರಬೇಕೆ|ಯಾವಾಗ ಮಾರ|ಮುನ್ಸೂಚನೆ|ಸಲಹೆ|कब बेच|बेचना चाहिए|अनुमान|भविष्य|सलाह|सुझाव/i],
  ["demand",      /demand|ಬೇಡಿಕೆ|मांग|माँग|डिमांड/i],
  ["market_price",/price|rate|bhav|cost|ಬೆಲೆ|ದರ|भाव|कीमत|दाम|रेट/i],
  ["equipment",   /equipment|discount|tool|seed|fertili|sprayer|tractor|tiller|ಉಪಕರಣ|ರಿಯಾಯಿತಿ|ಬೀಜ|ಗೊಬ್ಬರ|उपकरण|छूट|बीज|खाद|औज़ार/i],
  ["wallet",      /wallet|balance|fund|ವಾಲೆಟ್|ಬ್ಯಾಲೆನ್ಸ್|वॉलेट|बैलेंस/i],
  ["my_listings", /my (listing|product|crop)s?|listings|ನನ್ನ ಉತ್ಪನ್ನ|ನನ್ನ ಪಟ್ಟಿ|मेरे उत्पाद|मेरी लिस्टिंग/i],
  ["platform",    /how (does|do) (this|the) (platform|website|app)|what is agriconnect|how it works|ಹೇಗೆ ಕೆಲಸ|ವೇದಿಕೆ|कैसे काम|प्लेटफ़ॉर्म|प्लेटफार्म/i],
  ["greet",       /^(hi|hello|hey|namaste|namaskara)\b|ನಮಸ್ಕಾರ|ನಮಸ್ತೆ|नमस्ते|नमस्कार/i],
];

const Bot = {
  detectCrop(text) {
    const s = text.toLowerCase();
    for (const [crop, words] of Object.entries(CROP_WORDS)) if (words.some((w) => s.includes(w.toLowerCase()))) return crop;
    return null;
  },
  detectIntent(text) {
    for (const [name, re] of INTENTS) if (re.test(text)) return name;
    return this.detectCrop(text) ? "market_price" : "help";
  },
  cropName(crop, lang) { return (CROP_LOCAL[lang] && CROP_LOCAL[lang][crop]) || crop; },

  // Collects the user's real data for answers (and for the LLM context)
  context(user) {
    const ctx = { role: user ? user.role : "guest", name: user ? user.full_name : "" };
    if (!user) return ctx;
    if (user.role === "farmer") {
      const mine = DB.where("products", (p) => p.farmer_id === user.id);
      ctx.location = { village: user.village, district: user.district, state: user.state };
      ctx.points = Svc.points(user.id);
      ctx.active = mine.filter((p) => p.status === "active").map((p) => {
        const bids = Svc.liveBids(p.id);
        return { id: p.id, crop: p.crop_name, quantity: p.quantity, unit: p.unit, min_price: p.min_price, expected_price: p.expected_price, ends: p.auction_end_at, open: Svc.isOpen(p),
          bids: bids.map((b) => ({ buyer: Svc.userName(b.buyer_id), amount: b.amount, quantity: b.quantity, delivery: b.delivery })) };
      });
      ctx.sold = DB.where("transactions", (t) => t.farmer_id === user.id).length;
    }
    if (user.role === "buyer") {
      const fresh = DB.get("users", user.id);
      ctx.wallet = fresh.wallet_balance;
      ctx.myBids = DB.where("bids", (b) => b.buyer_id === user.id && b.status === "active").map((b) => {
        const p = DB.get("products", b.product_id), top = Svc.highest(p.id);
        return { crop: p.crop_name, unit: p.unit, my_amount: b.amount, leading: top && top.id === b.id, highest: top ? top.amount : null };
      });
    }
    return ctx;
  },

  // ---------------- built-in answers ----------------
  answer(text, lang, user) {
    const intent = this.detectIntent(text);
    let crop = this.detectCrop(text);
    const ctx = this.context(user);
    const L = (en, kn, hi) => ({ en, kn, hi }[lang] || en);
    const SAMPLE = L("(Sample market data, not live prices.)", "(ಮಾದರಿ ಮಾರುಕಟ್ಟೆ ಡೇಟಾ, ನೇರ ಬೆಲೆಗಳಲ್ಲ.)", "(नमूना बाज़ार डेटा, लाइव भाव नहीं।)");
    const ESTIMATE = L("This is an estimate, not a guaranteed price.", "ಇದು ಅಂದಾಜು ಮಾತ್ರ, ಖಾತರಿ ಬೆಲೆ ಅಲ್ಲ.", "यह केवल अनुमान है, गारंटीशुदा कीमत नहीं।");
    const needLogin = (what) => L(`Please log in as a farmer to see ${what}.`, `${what} ನೋಡಲು ರೈತರಾಗಿ ಲಾಗಿನ್ ಮಾಡಿ.`, `${what} देखने के लिए किसान के रूप में लॉगिन करें।`);
    if (!crop && ctx.active && ctx.active.length) crop = ctx.active[0].crop in CROP_BASE ? ctx.active[0].crop : null;

    switch (intent) {
      case "greet":
        return L(`Namaste${ctx.name ? " " + ctx.name : ""}! I'm AgriBot. Ask me about your bids, reward points, market prices or how to list crops.`,
                 `ನಮಸ್ಕಾರ${ctx.name ? " " + ctx.name : ""}! ನಾನು ಅಗ್ರಿಬಾಟ್. ನಿಮ್ಮ ಬಿಡ್‌ಗಳು, ಬಹುಮಾನ ಅಂಕಗಳು, ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು ಅಥವಾ ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡುವ ಬಗ್ಗೆ ಕೇಳಿ.`,
                 `नमस्ते${ctx.name ? " " + ctx.name : ""}! मैं एग्रीबॉट हूँ। अपनी बोलियों, रिवॉर्ड पॉइंट, बाज़ार भाव या फसल सूचीबद्ध करने के बारे में पूछें।`);

      case "points": {
        if (ctx.role !== "farmer") return needLogin(L("reward points", "ಬಹುಮಾನ ಅಂಕಗಳನ್ನು", "रिवॉर्ड पॉइंट"));
        const p = ctx.points;
        return L(`You have ${p.balance} reward points (earned ${p.earned}, redeemed ${p.redeemed}). Points are loyalty credits for seeds, tools and equipment discounts. They are not cash and cannot be withdrawn. You earn +200 for every completed sale and +20 for each listing.`,
                 `ನಿಮ್ಮ ಬಳಿ ${p.balance} ಬಹುಮಾನ ಅಂಕಗಳಿವೆ (ಗಳಿಸಿದ್ದು ${p.earned}, ಬಳಸಿದ್ದು ${p.redeemed}). ಈ ಅಂಕಗಳನ್ನು ಬೀಜ, ಉಪಕರಣಗಳ ರಿಯಾಯಿತಿಗೆ ಬಳಸಬಹುದು; ಇವು ನಗದು ಅಲ್ಲ, ಹಿಂಪಡೆಯಲು ಆಗುವುದಿಲ್ಲ. ಪ್ರತಿ ಯಶಸ್ವಿ ಮಾರಾಟಕ್ಕೆ +200, ಪ್ರತಿ ಪಟ್ಟಿಗೆ +20 ಅಂಕ.`,
                 `आपके पास ${p.balance} रिवॉर्ड पॉइंट हैं (कमाए ${p.earned}, उपयोग किए ${p.redeemed})। ये पॉइंट बीज, औज़ार और उपकरणों पर छूट के लिए हैं; ये नकद नहीं हैं और निकाले नहीं जा सकते। हर सफल बिक्री पर +200 और हर लिस्टिंग पर +20 पॉइंट मिलते हैं।`);
      }

      case "how_list":
        return L("To list a crop: 1) Open your Farmer Dashboard → My Products. 2) Click “Add product”. 3) Choose the crop, quantity and unit, quality, harvest date, expected price and minimum acceptable price. 4) Add a photo and description (earns +10 bonus points). 5) Choose the auction duration and click Publish. Buyers are notified immediately.",
                 "ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡಲು: 1) ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ → ನನ್ನ ಉತ್ಪನ್ನಗಳು ತೆರೆಯಿರಿ. 2) “ಉತ್ಪನ್ನ ಸೇರಿಸಿ” ಒತ್ತಿ. 3) ಬೆಳೆ, ಪ್ರಮಾಣ, ಗುಣಮಟ್ಟ, ಕೊಯ್ಲು ದಿನಾಂಕ, ನಿರೀಕ್ಷಿತ ಬೆಲೆ ಮತ್ತು ಕನಿಷ್ಠ ಬೆಲೆ ನಮೂದಿಸಿ. 4) ಫೋಟೋ ಮತ್ತು ವಿವರಣೆ ಸೇರಿಸಿ (+10 ಅಂಕ). 5) ಹರಾಜು ಅವಧಿ ಆರಿಸಿ ಪ್ರಕಟಿಸಿ. ಖರೀದಿದಾರರಿಗೆ ತಕ್ಷಣ ಸೂಚನೆ ಹೋಗುತ್ತದೆ.",
                 "फसल सूचीबद्ध करने के लिए: 1) किसान डैशबोर्ड → मेरे उत्पाद खोलें। 2) “उत्पाद जोड़ें” दबाएँ। 3) फसल, मात्रा, गुणवत्ता, कटाई की तारीख, अपेक्षित कीमत और न्यूनतम कीमत भरें। 4) फोटो और विवरण जोड़ें (+10 पॉइंट)। 5) नीलामी की अवधि चुनकर प्रकाशित करें। खरीदारों को तुरंत सूचना मिलती है।");

      case "how_bid":
        return L("Bidding works like a stock market: buyers place bids per unit on your listing, and each new bid must be higher than the current highest bid and at least your minimum price. Buyers can raise their bids until the auction timer ends. You see every bid live and can accept the best one. Accepting closes the listing, rejects the other bids, records the transaction and gives you +200 reward points.",
                 "ಬಿಡ್ಡಿಂಗ್ ಷೇರು ಮಾರುಕಟ್ಟೆಯಂತೆ: ಖರೀದಿದಾರರು ಪ್ರತಿ ಯೂನಿಟ್‌ಗೆ ಬಿಡ್ ಮಾಡುತ್ತಾರೆ; ಹೊಸ ಬಿಡ್ ಪ್ರಸ್ತುತ ಅತ್ಯಧಿಕ ಬಿಡ್‌ಗಿಂತ ಹೆಚ್ಚು ಮತ್ತು ನಿಮ್ಮ ಕನಿಷ್ಠ ಬೆಲೆಗಿಂತ ಕಡಿಮೆ ಇರಬಾರದು. ಸಮಯ ಮುಗಿಯುವವರೆಗೆ ಬಿಡ್ ಹೆಚ್ಚಿಸಬಹುದು. ನೀವು ಎಲ್ಲಾ ಬಿಡ್‌ಗಳನ್ನು ನೇರವಾಗಿ ನೋಡಿ ಉತ್ತಮವಾದುದನ್ನು ಒಪ್ಪಬಹುದು. ಒಪ್ಪಿದಾಗ ಪಟ್ಟಿ ಮುಚ್ಚುತ್ತದೆ, ವಹಿವಾಟು ದಾಖಲಾಗುತ್ತದೆ ಮತ್ತು +200 ಅಂಕ ಸಿಗುತ್ತದೆ.",
                 "बोली शेयर बाज़ार की तरह काम करती है: खरीदार प्रति यूनिट बोली लगाते हैं; नई बोली मौजूदा सबसे ऊँची बोली से ज़्यादा और आपकी न्यूनतम कीमत से कम नहीं होनी चाहिए। समय खत्म होने तक खरीदार बोली बढ़ा सकते हैं। आप हर बोली लाइव देखते हैं और सबसे अच्छी स्वीकार कर सकते हैं। स्वीकार करने पर लिस्टिंग बंद होती है, लेन-देन दर्ज होता है और +200 पॉइंट मिलते हैं।");

      case "compare":
      case "highest_bid": {
        if (ctx.role === "buyer") {
          if (!ctx.myBids.length) return L("You have no active bids right now. Browse the marketplace to place one.", "ಈಗ ನಿಮ್ಮ ಯಾವುದೇ ಸಕ್ರಿಯ ಬಿಡ್ ಇಲ್ಲ.", "अभी आपकी कोई सक्रिय बोली नहीं है।");
          return ctx.myBids.map((b) => L(`${b.crop}: your bid ${UI.money(b.my_amount)}/${b.unit} — ${b.leading ? "you are leading ✅" : `highest is ${UI.money(b.highest)}/${b.unit}`}`,
            `${this.cropName(b.crop, "kn")}: ನಿಮ್ಮ ಬಿಡ್ ${UI.money(b.my_amount)}/${b.unit} — ${b.leading ? "ನೀವು ಮುಂದಿದ್ದೀರಿ ✅" : `ಅತ್ಯಧಿಕ ${UI.money(b.highest)}/${b.unit}`}`,
            `${this.cropName(b.crop, "hi")}: आपकी बोली ${UI.money(b.my_amount)}/${b.unit} — ${b.leading ? "आप आगे हैं ✅" : `सबसे ऊँची ${UI.money(b.highest)}/${b.unit}`}`)).join("\n");
        }
        if (ctx.role !== "farmer") return needLogin(L("your offers", "ನಿಮ್ಮ ಆಫರ್‌ಗಳನ್ನು", "अपने ऑफ़र"));
        let list = ctx.active.filter((p) => p.bids.length);
        if (crop) { const f = list.filter((p) => p.crop === crop); if (f.length) list = f; }
        if (!list.length) return L("You have no bids on your active listings yet. Listings with a photo and a fair price get more bids.", "ನಿಮ್ಮ ಸಕ್ರಿಯ ಪಟ್ಟಿಗಳಿಗೆ ಇನ್ನೂ ಬಿಡ್ ಬಂದಿಲ್ಲ.", "आपकी सक्रिय लिस्टिंग पर अभी कोई बोली नहीं है।");
        return list.map((p) => {
          const top = p.bids[0];
          const others = intent === "compare" ? "\n" + p.bids.map((b, i) => `  ${i + 1}. ${b.buyer}: ${UI.money(b.amount)}/${p.unit} × ${UI.num(b.quantity)} ${p.unit} = ${UI.money(b.amount * b.quantity)}${b.delivery ? " (" + b.delivery + ")" : ""}`).join("\n") : "";
          const diff = Math.round((top.amount - p.min_price) * 100) / 100;
          return L(`${p.crop} (${UI.num(p.quantity)} ${p.unit}): highest bid is ${top.buyer} at ${UI.money(top.amount)}/${p.unit} for ${UI.num(top.quantity)} ${p.unit}, which is ${UI.money(diff)} above your minimum price. ${p.bids.length} buyer(s) bidding.${others}`,
                   `${this.cropName(p.crop, "kn")} (${UI.num(p.quantity)} ${p.unit}): ಅತ್ಯಧಿಕ ಬಿಡ್ ${top.buyer} — ${UI.money(top.amount)}/${p.unit}, ${UI.num(top.quantity)} ${p.unit}ಗೆ. ಇದು ನಿಮ್ಮ ಕನಿಷ್ಠ ಬೆಲೆಗಿಂತ ${UI.money(diff)} ಹೆಚ್ಚು. ${p.bids.length} ಖರೀದಿದಾರರು ಬಿಡ್ ಮಾಡಿದ್ದಾರೆ.${others}`,
                   `${this.cropName(p.crop, "hi")} (${UI.num(p.quantity)} ${p.unit}): सबसे ऊँची बोली ${top.buyer} की है — ${UI.money(top.amount)}/${p.unit}, ${UI.num(top.quantity)} ${p.unit} के लिए। यह आपकी न्यूनतम कीमत से ${UI.money(diff)} ज़्यादा है। ${p.bids.length} खरीदार बोली लगा रहे हैं।${others}`);
        }).join("\n\n");
      }

      case "best_market": {
        if (!crop) return L("Which crop? For example: “Which market is best for onions?”", "ಯಾವ ಬೆಳೆ? ಉದಾ: “ಈರುಳ್ಳಿಗೆ ಯಾವ ಮಾರುಕಟ್ಟೆ ಉತ್ತಮ?”", "कौन सी फसल? जैसे: “प्याज़ के लिए कौन सी मंडी अच्छी है?”");
        const own = ctx.active && ctx.active.find((p) => p.crop === crop);
        const qtyQ = own ? Market.toQuintal(own.quantity, own.unit) : 10;
        const recs = Market.recommend({ crop, quantityQuintal: qtyQ, state: ctx.location?.state || "", district: ctx.location?.district || "" }).slice(0, 3);
        if (!recs.length) return L(`I don't have market data for ${crop} yet.`, `${crop}ಗೆ ಮಾರುಕಟ್ಟೆ ಡೇಟಾ ಇಲ್ಲ.`, `${crop} के लिए बाज़ार डेटा नहीं है।`);
        const lines = recs.map((r, i) => `${i + 1}. ${r.market} (${r.state}) — ${UI.money(r.modal)}/q, ${L("after transport ≈", "ಸಾಗಣೆ ನಂತರ ≈", "ढुलाई के बाद ≈")} ${UI.money(r.net)}/q, ${L("demand", "ಬೇಡಿಕೆ", "माँग")}: ${L(r.demand, { High: "ಹೆಚ್ಚು", Moderate: "ಮಧ್ಯಮ", Low: "ಕಡಿಮೆ" }[r.demand], { High: "अधिक", Moderate: "मध्यम", Low: "कम" }[r.demand])}`).join("\n");
        const intro = L(`Best markets for ${crop}${ctx.location ? " from " + ctx.location.district : ""}:`, `${ctx.location ? ctx.location.district + "ದಿಂದ " : ""}${this.cropName(crop, "kn")}ಗೆ ಉತ್ತಮ ಮಾರುಕಟ್ಟೆಗಳು:`, `${ctx.location ? ctx.location.district + " से " : ""}${this.cropName(crop, "hi")} के लिए बेहतर मंडियाँ:`);
        const tip = L("Selling on AgriConnect can save the commission. Compare these prices with your bids.", "AgriConnect ನಲ್ಲಿ ಮಾರಿದರೆ ಕಮಿಷನ್ ಉಳಿಯಬಹುದು. ಈ ಬೆಲೆಗಳನ್ನು ನಿಮ್ಮ ಬಿಡ್‌ಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ.", "AgriConnect पर बेचने से कमीशन बच सकता है। इन भावों की तुलना अपनी बोलियों से करें।");
        return `${intro}\n${lines}\n${tip} ${SAMPLE} ${L("Transport costs are rough assumptions.", "ಸಾಗಣೆ ವೆಚ್ಚ ಅಂದಾಜು.", "ढुलाई लागत अनुमानित है।")}`;
      }

      case "sell_advice": {
        if (!crop) return L("Which crop should I analyse? For example: “Should I sell tomatoes now?”", "ಯಾವ ಬೆಳೆ? ಉದಾ: “ಟೊಮೆಟೊ ಈಗ ಮಾರಬೇಕೆ?”", "कौन सी फसल? जैसे: “क्या मुझे अभी टमाटर बेचना चाहिए?”");
        const avg = Market.averageSeries(crop, {}, 60);
        const fc = Market.forecast(avg, 7);
        if (!fc) return L("Not enough data.", "ಸಾಕಷ್ಟು ಡೇಟಾ ಇಲ್ಲ.", "पर्याप्त डेटा नहीं है।");
        const now = avg[avg.length - 1].modal, next = fc.points[6];
        const dir = next.modal > now * 1.02 ? "up" : next.modal < now * 0.98 ? "down" : "flat";
        const perishable = ["Tomato", "Onion", "Potato"].includes(crop);
        const adv = {
          up: L(`The trend is rising. If your crop can be stored safely${perishable ? " (tomatoes spoil fast, so be careful)" : ""}, keeping the listing open a little longer may bring higher bids.`, "ಬೆಲೆ ಏರುತ್ತಿದೆ. ಸುರಕ್ಷಿತವಾಗಿ ಸಂಗ್ರಹಿಸಬಹುದಾದರೆ ಸ್ವಲ್ಪ ಕಾಯುವುದು ಲಾಭವಾಗಬಹುದು.", "भाव बढ़ रहे हैं। अगर फसल सुरक्षित रखी जा सकती है, तो थोड़ा इंतज़ार फ़ायदेमंद हो सकता है।"),
          down: L("The trend is falling. Accepting a good bid soon may be safer.", "ಬೆಲೆ ಇಳಿಯುತ್ತಿದೆ. ಉತ್ತಮ ಬಿಡ್ ಬಂದರೆ ಬೇಗ ಒಪ್ಪುವುದು ಸುರಕ್ಷಿತ.", "भाव गिर रहे हैं। अच्छी बोली जल्दी स्वीकार करना सुरक्षित हो सकता है।"),
          flat: L("Prices look stable. Accept any bid that is at or above the average market price.", "ಬೆಲೆ ಸ್ಥಿರವಾಗಿದೆ. ಸರಾಸರಿ ಬೆಲೆಗಿಂತ ಹೆಚ್ಚಿನ ಬಿಡ್ ಒಪ್ಪಬಹುದು.", "भाव स्थिर हैं। औसत भाव या उससे ज़्यादा की बोली स्वीकार कर सकते हैं।"),
        }[dir];
        return L(`${crop}: average now ${UI.money(now)}/q. 7-day estimate ${UI.money(next.modal)}/q (likely range ${UI.money(next.low)}–${UI.money(next.high)}). ${adv} ${ESTIMATE} ${SAMPLE}`,
                 `${this.cropName(crop, "kn")}: ಈಗಿನ ಸರಾಸರಿ ${UI.money(now)}/ಕ್ವಿಂಟಾಲ್. 7 ದಿನಗಳ ಅಂದಾಜು ${UI.money(next.modal)} (ಸಾಧ್ಯ ವ್ಯಾಪ್ತಿ ${UI.money(next.low)}–${UI.money(next.high)}). ${adv} ${ESTIMATE} ${SAMPLE}`,
                 `${this.cropName(crop, "hi")}: अभी औसत ${UI.money(now)}/क्विंटल। 7 दिन का अनुमान ${UI.money(next.modal)} (संभावित दायरा ${UI.money(next.low)}–${UI.money(next.high)})। ${adv} ${ESTIMATE} ${SAMPLE}`);
      }

      case "demand": {
        if (!crop) return L("Which crop? For example: “What is the demand for onions?”", "ಯಾವ ಬೆಳೆ?", "कौन सी फसल?");
        const rows = Market.marketsFor({ crop }).map((m) => ({ m, d: Market.demand(crop, m.market) })).sort((a, b) => b.d.ratio - a.d.ratio).slice(0, 3);
        return L(`Highest demand for ${crop} (fewer arrivals than usual): ${rows.map((r) => `${r.m.market} (${r.d.level})`).join(", ")}. ${SAMPLE}`,
                 `${this.cropName(crop, "kn")}ಗೆ ಹೆಚ್ಚು ಬೇಡಿಕೆ: ${rows.map((r) => r.m.market).join(", ")}. ${SAMPLE}`,
                 `${this.cropName(crop, "hi")} की सबसे ज़्यादा माँग: ${rows.map((r) => r.m.market).join(", ")}। ${SAMPLE}`);
      }

      case "market_price": {
        if (!crop) return L("Which crop? For example: “What is the current market price of rice?”", "ಯಾವ ಬೆಳೆ? ಉದಾ: “ಅಕ್ಕಿಯ ಈಗಿನ ಬೆಲೆ ಎಷ್ಟು?”", "कौन सी फसल? जैसे: “चावल का आज का भाव क्या है?”");
        const ms = Market.marketsFor({ crop }).map((m) => Market.latest(crop, m.market)).sort((a, b) => b.modal - a.modal);
        const avg = Math.round(ms.reduce((s, r) => s + r.modal, 0) / ms.length);
        const top = ms[0], low = ms[ms.length - 1];
        const perKg = crop === "Sugarcane" ? "" : L(` (≈ ${UI.money(avg / 100, 2)}/kg)`, ` (≈ ${UI.money(avg / 100, 2)}/ಕೆಜಿ)`, ` (≈ ${UI.money(avg / 100, 2)}/किलो)`);
        return L(`${crop}: average modal price ${UI.money(avg)}/quintal${perKg} across ${ms.length} markets. Highest: ${top.market} ${UI.money(top.modal)}. Lowest: ${low.market} ${UI.money(low.modal)}. ${SAMPLE} See Market Prices for charts.`,
                 `${this.cropName(crop, "kn")}: ${ms.length} ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಸರಾಸರಿ ಬೆಲೆ ${UI.money(avg)}/ಕ್ವಿಂಟಾಲ್${perKg}. ಅತ್ಯಧಿಕ: ${top.market} ${UI.money(top.modal)}. ಕಡಿಮೆ: ${low.market} ${UI.money(low.modal)}. ${SAMPLE}`,
                 `${this.cropName(crop, "hi")}: ${ms.length} मंडियों में औसत भाव ${UI.money(avg)}/क्विंटल${perKg}। सबसे ज़्यादा: ${top.market} ${UI.money(top.modal)}। सबसे कम: ${low.market} ${UI.money(low.modal)}। ${SAMPLE}`);
      }

      case "equipment": {
        const items = DB.where("equipment", (e) => e.is_active).sort((a, b) => (b.original_price - b.discounted_price) / b.original_price - (a.original_price - a.discounted_price) / a.original_price).slice(0, 3);
        const lines = items.map((e) => `• ${e.name}: ${UI.money(e.discounted_price)} (${L("was", "ಮೊದಲು", "पहले")} ${UI.money(e.original_price)}), ${L("use up to", "ಗರಿಷ್ಠ", "अधिकतम")} ${e.max_points} ${L("points", "ಅಂಕ", "पॉइंट")}`).join("\n");
        return L(`Top equipment discounts (sample offers):\n${lines}\nOpen the Equipment page to apply your reward points.`, `ಉತ್ತಮ ಉಪಕರಣ ರಿಯಾಯಿತಿಗಳು (ಮಾದರಿ):\n${lines}\nಅಂಕ ಬಳಸಲು ಉಪಕರಣಗಳ ಪುಟ ತೆರೆಯಿರಿ.`, `सबसे अच्छी उपकरण छूट (नमूना):\n${lines}\nपॉइंट इस्तेमाल करने के लिए उपकरण पेज खोलें।`);
      }

      case "wallet":
        if (ctx.role !== "buyer") return L("The prepaid wallet is for buyers. Farmers never pay any fees.", "ವಾಲೆಟ್ ಖರೀದಿದಾರರಿಗೆ ಮಾತ್ರ. ರೈತರು ಯಾವುದೇ ಶುಲ್ಕ ಕೊಡಬೇಕಿಲ್ಲ.", "वॉलेट केवल खरीदारों के लिए है। किसानों से कोई शुल्क नहीं लिया जाता।");
        return L(`Your demo wallet balance is ${UI.money(ctx.wallet)} (simulated money, not real).`, `ನಿಮ್ಮ ಡೆಮೊ ವಾಲೆಟ್ ಬ್ಯಾಲೆನ್ಸ್ ${UI.money(ctx.wallet)} (ಅನುಕರಣೆ ಹಣ).`, `आपका डेमो वॉलेट बैलेंस ${UI.money(ctx.wallet)} है (नकली डेमो राशि)।`);

      case "my_listings":
        if (ctx.role !== "farmer") return needLogin(L("your listings", "ನಿಮ್ಮ ಪಟ್ಟಿಗಳನ್ನು", "अपनी लिस्टिंग"));
        if (!ctx.active.length) return L("You have no active listings. Say “How do I list my crops?” for help.", "ನಿಮ್ಮ ಯಾವುದೇ ಸಕ್ರಿಯ ಪಟ್ಟಿ ಇಲ್ಲ.", "आपकी कोई सक्रिय लिस्टिंग नहीं है।");
        return ctx.active.map((p) => `• ${this.cropName(p.crop, lang)} — ${UI.num(p.quantity)} ${p.unit}, ${p.bids.length} ${L("bids", "ಬಿಡ್", "बोलियाँ")}${p.bids[0] ? ", " + L("highest", "ಅತ್ಯಧಿಕ", "सबसे ऊँची") + " " + UI.money(p.bids[0].amount) : ""}`).join("\n");

      case "platform":
        return L("AgriConnect AI connects farmers directly with buyers. Farmers list crops for free, buyers compete with live bids, and the farmer accepts the best offer. Every transaction is recorded, and farmers earn reward points for equipment discounts.",
                 "AgriConnect AI ರೈತರನ್ನು ನೇರವಾಗಿ ಖರೀದಿದಾರರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ. ರೈತರು ಉಚಿತವಾಗಿ ಪಟ್ಟಿ ಮಾಡುತ್ತಾರೆ, ಖರೀದಿದಾರರು ನೇರ ಬಿಡ್ ಮೂಲಕ ಸ್ಪರ್ಧಿಸುತ್ತಾರೆ, ರೈತರು ಉತ್ತಮ ಆಫರ್ ಒಪ್ಪುತ್ತಾರೆ.",
                 "AgriConnect AI किसानों को सीधे खरीदारों से जोड़ता है। किसान मुफ़्त में फसल सूचीबद्ध करते हैं, खरीदार लाइव बोली लगाते हैं, और किसान सबसे अच्छा ऑफ़र स्वीकार करते हैं।");

      default:
        return L("I can help with: your highest bids, comparing offers, reward points, market prices, the best market to sell in, crop demand, how to list crops, bidding, and equipment discounts. Try one of the suggested questions.",
                 "ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ: ಅತ್ಯಧಿಕ ಬಿಡ್, ಆಫರ್ ಹೋಲಿಕೆ, ಬಹುಮಾನ ಅಂಕ, ಮಾರುಕಟ್ಟೆ ಬೆಲೆ, ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ, ಬೇಡಿಕೆ, ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡುವುದು, ಉಪಕರಣ ರಿಯಾಯಿತಿ. ಸೂಚಿಸಿದ ಪ್ರಶ್ನೆಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ.",
                 "मैं मदद कर सकता हूँ: सबसे ऊँची बोली, ऑफ़र की तुलना, रिवॉर्ड पॉइंट, बाज़ार भाव, सही मंडी, माँग, फसल सूचीबद्ध करना, बोली प्रक्रिया और उपकरण छूट। सुझाए गए प्रश्न आज़माएँ।");
    }
  },

  suggestions(lang, role) {
    const S = {
      en: role === "buyer" ? ["Which bids am I leading?", "What is my wallet balance?", "What is the current market price of tomato?", "How does bidding work?"]
        : ["Which buyer has offered the highest price?", "How many reward points do I have?", "Where can I get a better price for tomatoes?", "What is the current market price of rice?", "How do I list my crops?", "Which market is suitable for selling onions?", "Should I sell tomatoes now?", "Show equipment discounts"],
      kn: ["ಯಾವ ಖರೀದಿದಾರರು ಅತ್ಯಧಿಕ ಬೆಲೆ ಕೊಟ್ಟಿದ್ದಾರೆ?", "ನನ್ನ ಬಳಿ ಎಷ್ಟು ಬಹುಮಾನ ಅಂಕಗಳಿವೆ?", "ಟೊಮೆಟೊಗೆ ಎಲ್ಲಿ ಉತ್ತಮ ಬೆಲೆ ಸಿಗುತ್ತದೆ?", "ಅಕ್ಕಿಯ ಈಗಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಎಷ್ಟು?", "ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡುವುದು ಹೇಗೆ?", "ಈರುಳ್ಳಿ ಮಾರಾಟಕ್ಕೆ ಯಾವ ಮಾರುಕಟ್ಟೆ ಸೂಕ್ತ?"],
      hi: ["किस खरीदार ने सबसे ऊँची कीमत दी है?", "मेरे पास कितने रिवॉर्ड पॉइंट हैं?", "टमाटर का बेहतर भाव कहाँ मिलेगा?", "चावल का आज का बाज़ार भाव क्या है?", "मैं अपनी फसल कैसे सूचीबद्ध करूँ?", "प्याज़ बेचने के लिए कौन सी मंडी उपयुक्त है?"],
    };
    return S[lang] || S.en;
  },

  // ---------------- optional LLM ----------------
  async askLLM(text, lang, user, history) {
    let key = "", model = LLM_DEFAULT_MODEL;
    try { key = sessionStorage.getItem("agri_llm_key") || ""; model = sessionStorage.getItem("agri_llm_model") || model; } catch (e) {}
    if (!key) return null;
    const langName = LANGUAGES.find((l) => l.code === lang)?.name || "English";
    const ctx = this.context(user);
    const crops = Object.keys(CROP_BASE).map((c) => ({ crop: c, avg_modal_price_per_quintal: Market.avgLatest(c), source: "SAMPLE dataset (not live)" }));
    const system = `You are AgriBot, the assistant of AgriConnect AI, a platform where farmers list crops and buyers bid. Reply ONLY in ${langName}, in short simple sentences suitable for farmers with limited digital literacy (max ~120 words).
Use ONLY the data below for facts about listings, bids, points and prices. Never invent prices or buyers. Market prices are from a SAMPLE dataset: always say so. Any prediction is an estimate, never guaranteed. Reward points are loyalty credits, not cash. The wallet is simulated (no real money).
USER DATA: ${JSON.stringify(ctx)}
SAMPLE MARKET PRICES: ${JSON.stringify(crops)}`;
    const messages = [...history.slice(-6), { role: "user", content: text }];
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model, max_tokens: 500, system, messages }),
    });
    if (!res.ok) throw new Error("LLM error " + res.status);
    const data = await res.json();
    return (data.content || []).map((c) => c.text || "").join("").trim() || null;
  },
};

/* ---------------- Voice (browser speech APIs) ---------------- */
const Voice = {
  Recognition: window.SpeechRecognition || window.webkitSpeechRecognition || null,
  canListen() { return !!this.Recognition; },
  canSpeak() { return "speechSynthesis" in window; },
  listen(lang, { onResult, onEnd, onError }) {
    if (!this.canListen()) { onError && onError("Voice input is not supported in this browser. Please use Google Chrome or Microsoft Edge, or type your question."); return null; }
    const rec = new this.Recognition();
    rec.lang = (LANGUAGES.find((l) => l.code === lang) || {}).speech || "en-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const txt = Array.from(e.results).map((r) => r[0].transcript).join("");
      onResult && onResult(txt, e.results[e.results.length - 1].isFinal);
    };
    rec.onerror = (e) => onError && onError(e.error === "not-allowed" ? "Microphone permission was blocked. Allow the microphone in your browser settings." : e.error === "network" ? "Voice recognition needs an internet connection in this browser." : "Voice input error: " + e.error);
    rec.onend = () => onEnd && onEnd();
    try { rec.start(); } catch (e) { onError && onError("Could not start the microphone."); }
    return rec;
  },
  speak(text, lang) {
    if (!this.canSpeak()) { UI.toast("Read-aloud is not supported in this browser.", "error"); return; }
    speechSynthesis.cancel();
    const code = (LANGUAGES.find((l) => l.code === lang) || {}).speech || "en-IN";
    const u = new SpeechSynthesisUtterance(text.replace(/[•✅🎉]/g, ""));
    u.lang = code;
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === code) || voices.find((x) => x.lang.startsWith(code.slice(0, 2)));
    if (v) u.voice = v;
    else if (lang !== "en") UI.toast(`No ${LANGUAGES.find((l) => l.code === lang)?.name} voice is installed on this device. The browser will try its default voice.`, "error");
    u.rate = 0.95;
    speechSynthesis.speak(u);
  },
  stop() { if (this.canSpeak()) speechSynthesis.cancel(); },
};
