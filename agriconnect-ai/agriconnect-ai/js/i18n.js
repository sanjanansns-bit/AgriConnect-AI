/* =========================================================
   i18n.js — interface translations.
   English, Kannada and Hindi are implemented. To add another of the
   22 languages: add a block below with the same keys and set
   available:true for it in config.js. Missing keys fall back to English.
   ========================================================= */
const STRINGS = {
  en: {
    nav_home: "Home", nav_about: "About", nav_market: "Marketplace", nav_how: "How It Works", nav_ai: "AI Assistant",
    nav_prices: "Market Prices", nav_equipment: "Equipment", nav_dashboard: "Dashboard", login: "Login", register: "Register", logout: "Logout",
    profile: "Profile", notifications: "Notifications",
    hero_eyebrow: "Farmer-to-market direct trading",
    hero_title: "Empowering Farmers. Connecting Markets. Creating Better Opportunities.",
    hero_desc: "Sell directly to buyers, receive competitive bids, discover better market prices, and grow your agricultural business with AI.",
    join_farmer: "Join as Farmer", join_buyer: "Join as Buyer", explore: "Explore Marketplace",
    free_reg: "Free farmer registration", no_sub: "No subscription", transparent: "Transparent bids",
    d_products: "Total listed products", d_active_bids: "Active bids", d_highest: "Highest received bid", d_completed: "Completed transactions", d_points: "Reward points",
    t_overview: "Overview", t_products: "My Products", t_live: "Live Bidding", t_offers: "Received Offers", t_accepted: "Accepted Bids", t_history: "Transaction History",
    t_insights: "Market Price Insights", t_ai: "AI Recommendations", t_rewards: "Reward Points", t_settings: "Profile Settings",
    t_browse: "Browse Products", t_mybids: "My Bids", t_purchases: "Purchase History", t_wallet: "Wallet",
    add_product: "Add product", place_bid: "Place bid", accept: "Accept", reject: "Reject", save: "Save", cancel: "Cancel", search: "Search",
    highest_bid: "Highest current bid", buyers_bidding: "Participating buyers", time_left: "Remaining auction time",
    bot_title: "AgriBot – Your Smart Farming Market Assistant", bot_placeholder: "Type your question…", bot_listening: "Listening… speak now",
    language: "Language",
  },
  kn: {
    nav_home: "ಮುಖಪುಟ", nav_about: "ನಮ್ಮ ಬಗ್ಗೆ", nav_market: "ಮಾರುಕಟ್ಟೆ", nav_how: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ", nav_ai: "AI ಸಹಾಯಕ",
    nav_prices: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು", nav_equipment: "ಉಪಕರಣಗಳು", nav_dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", login: "ಲಾಗಿನ್", register: "ನೋಂದಣಿ", logout: "ಲಾಗ್ ಔಟ್",
    profile: "ಪ್ರೊಫೈಲ್", notifications: "ಅಧಿಸೂಚನೆಗಳು",
    hero_eyebrow: "ರೈತರಿಂದ ನೇರವಾಗಿ ಮಾರುಕಟ್ಟೆಗೆ",
    hero_title: "ರೈತರನ್ನು ಸಬಲೀಕರಿಸುವುದು. ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಸಂಪರ್ಕಿಸುವುದು. ಉತ್ತಮ ಅವಕಾಶಗಳನ್ನು ಸೃಷ್ಟಿಸುವುದು.",
    hero_desc: "ಖರೀದಿದಾರರಿಗೆ ನೇರವಾಗಿ ಮಾರಾಟ ಮಾಡಿ, ಸ್ಪರ್ಧಾತ್ಮಕ ಬಿಡ್‌ಗಳನ್ನು ಪಡೆಯಿರಿ, ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳನ್ನು ತಿಳಿಯಿರಿ ಮತ್ತು AI ಸಹಾಯದಿಂದ ನಿಮ್ಮ ಕೃಷಿ ವ್ಯವಹಾರವನ್ನು ಬೆಳೆಸಿ.",
    join_farmer: "ರೈತರಾಗಿ ಸೇರಿ", join_buyer: "ಖರೀದಿದಾರರಾಗಿ ಸೇರಿ", explore: "ಮಾರುಕಟ್ಟೆ ನೋಡಿ",
    free_reg: "ರೈತರಿಗೆ ಉಚಿತ ನೋಂದಣಿ", no_sub: "ಚಂದಾದಾರಿಕೆ ಇಲ್ಲ", transparent: "ಪಾರದರ್ಶಕ ಬಿಡ್‌ಗಳು",
    d_products: "ಒಟ್ಟು ಪಟ್ಟಿ ಮಾಡಿದ ಉತ್ಪನ್ನಗಳು", d_active_bids: "ಸಕ್ರಿಯ ಬಿಡ್‌ಗಳು", d_highest: "ಅತ್ಯಧಿಕ ಬಿಡ್", d_completed: "ಪೂರ್ಣಗೊಂಡ ವಹಿವಾಟುಗಳು", d_points: "ಬಹುಮಾನ ಅಂಕಗಳು",
    t_overview: "ಸಾರಾಂಶ", t_products: "ನನ್ನ ಉತ್ಪನ್ನಗಳು", t_live: "ನೇರ ಬಿಡ್ಡಿಂಗ್", t_offers: "ಬಂದ ಆಫರ್‌ಗಳು", t_accepted: "ಒಪ್ಪಿದ ಬಿಡ್‌ಗಳು", t_history: "ವಹಿವಾಟು ಇತಿಹಾಸ",
    t_insights: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮಾಹಿತಿ", t_ai: "AI ಸಲಹೆಗಳು", t_rewards: "ಬಹುಮಾನ ಅಂಕಗಳು", t_settings: "ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್",
    t_browse: "ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ", t_mybids: "ನನ್ನ ಬಿಡ್‌ಗಳು", t_purchases: "ಖರೀದಿ ಇತಿಹಾಸ", t_wallet: "ವಾಲೆಟ್",
    add_product: "ಉತ್ಪನ್ನ ಸೇರಿಸಿ", place_bid: "ಬಿಡ್ ಮಾಡಿ", accept: "ಒಪ್ಪಿಕೊಳ್ಳಿ", reject: "ತಿರಸ್ಕರಿಸಿ", save: "ಉಳಿಸಿ", cancel: "ರದ್ದು", search: "ಹುಡುಕಿ",
    highest_bid: "ಪ್ರಸ್ತುತ ಅತ್ಯಧಿಕ ಬಿಡ್", buyers_bidding: "ಭಾಗವಹಿಸುತ್ತಿರುವ ಖರೀದಿದಾರರು", time_left: "ಉಳಿದ ಸಮಯ",
    bot_title: "ಅಗ್ರಿಬಾಟ್ – ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ಸಹಾಯಕ", bot_placeholder: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ…", bot_listening: "ಕೇಳುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ",
    language: "ಭಾಷೆ",
  },
  hi: {
    nav_home: "होम", nav_about: "हमारे बारे में", nav_market: "बाज़ार", nav_how: "यह कैसे काम करता है", nav_ai: "AI सहायक",
    nav_prices: "बाज़ार भाव", nav_equipment: "उपकरण", nav_dashboard: "डैशबोर्ड", login: "लॉगिन", register: "रजिस्टर", logout: "लॉग आउट",
    profile: "प्रोफ़ाइल", notifications: "सूचनाएँ",
    hero_eyebrow: "किसान से सीधे बाज़ार तक",
    hero_title: "किसानों को सशक्त बनाना। बाज़ारों को जोड़ना। बेहतर अवसर बनाना।",
    hero_desc: "खरीदारों को सीधे बेचें, प्रतिस्पर्धी बोलियाँ पाएँ, बेहतर बाज़ार भाव जानें और AI के साथ अपना कृषि व्यवसाय बढ़ाएँ।",
    join_farmer: "किसान के रूप में जुड़ें", join_buyer: "खरीदार के रूप में जुड़ें", explore: "बाज़ार देखें",
    free_reg: "किसानों के लिए मुफ़्त पंजीकरण", no_sub: "कोई सदस्यता नहीं", transparent: "पारदर्शी बोलियाँ",
    d_products: "कुल सूचीबद्ध उत्पाद", d_active_bids: "सक्रिय बोलियाँ", d_highest: "सबसे ऊँची बोली", d_completed: "पूर्ण लेन-देन", d_points: "रिवॉर्ड पॉइंट",
    t_overview: "सारांश", t_products: "मेरे उत्पाद", t_live: "लाइव बोली", t_offers: "प्राप्त ऑफ़र", t_accepted: "स्वीकृत बोलियाँ", t_history: "लेन-देन इतिहास",
    t_insights: "बाज़ार भाव जानकारी", t_ai: "AI सुझाव", t_rewards: "रिवॉर्ड पॉइंट", t_settings: "प्रोफ़ाइल सेटिंग",
    t_browse: "उत्पाद देखें", t_mybids: "मेरी बोलियाँ", t_purchases: "खरीद इतिहास", t_wallet: "वॉलेट",
    add_product: "उत्पाद जोड़ें", place_bid: "बोली लगाएँ", accept: "स्वीकार करें", reject: "अस्वीकार करें", save: "सहेजें", cancel: "रद्द करें", search: "खोजें",
    highest_bid: "वर्तमान सबसे ऊँची बोली", buyers_bidding: "भाग लेने वाले खरीदार", time_left: "बचा हुआ समय",
    bot_title: "एग्रीबॉट – आपका स्मार्ट कृषि बाज़ार सहायक", bot_placeholder: "अपना प्रश्न लिखें…", bot_listening: "सुन रहा है… अब बोलें",
    language: "भाषा",
  },
};

const I18N = {
  lang: "en",
  init() {
    let saved = "en";
    try { saved = localStorage.getItem("agri_lang") || "en"; } catch (e) {}
    this.lang = STRINGS[saved] ? saved : "en";
    document.documentElement.lang = this.lang;
  },
  t(key) { return (STRINGS[this.lang] && STRINGS[this.lang][key]) || STRINGS.en[key] || key; },
  set(code, saveToProfile = true) {
    if (!STRINGS[code]) { UI.toast("This language is coming soon.", "error"); return; }
    this.lang = code;
    document.documentElement.lang = code;
    try { localStorage.setItem("agri_lang", code); } catch (e) {}
    const u = Auth.current();
    if (saveToProfile && u && u.preferred_language !== code) DB.tx(() => DB.update("users", u.id, { preferred_language: code }));
  },
  selectHtml(id = "lang-select", value = this.lang) {
    return `<select id="${id}" class="lang-select" aria-label="Language">
      ${LANGUAGES.map((l) => `<option value="${l.code}" ${l.code === value ? "selected" : ""} ${l.available ? "" : "disabled"}>${l.native}${l.available ? "" : " (coming soon)"}</option>`).join("")}
    </select>`;
  },
};
const t = (k) => I18N.t(k);
