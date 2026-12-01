/* =========================================================
   config.js — settings you can change without touching logic
   ========================================================= */

// Every page registers itself here (see js/pages/*.js)
const Pages = {};

// Reward rules (configurable). "per" says what makes a claim unique, so the
// same reward can never be claimed twice for the same thing.
const REWARD_RULES = {
  registration:          { points: 100, label: "Completed registration",            per: "once" },
  profile_complete:      { points: 50,  label: "Completed farmer profile",          per: "once" },
  product_listed:        { points: 20,  label: "Listed an agricultural product",    per: "product" },
  quality_listing:       { points: 10,  label: "Accurate listing (photo + details)", per: "product" },
  transaction_completed: { points: 200, label: "Completed a successful sale",       per: "transaction" },
  daily_login:           { points: 5,   label: "Daily platform activity",           per: "day" },
  agribot_used:          { points: 5,   label: "Used AgriBot assistant",            per: "day" },
};
const POINT_VALUE_RUPEES = 1; // 1 point = Rs 1 discount on equipment (loyalty credit, not cash)

// All 22 scheduled Indian languages. Only those with available:true have full
// translations in this prototype. The rest are ready to be added in i18n.js.
const LANGUAGES = [
  { code: "en",  name: "English",   native: "English",   speech: "en-IN", available: true },
  { code: "kn",  name: "Kannada",   native: "ಕನ್ನಡ",      speech: "kn-IN", available: true },
  { code: "hi",  name: "Hindi",     native: "हिन्दी",      speech: "hi-IN", available: true },
  { code: "as",  name: "Assamese",  native: "অসমীয়া",    speech: "as-IN" },
  { code: "bn",  name: "Bengali",   native: "বাংলা",      speech: "bn-IN" },
  { code: "brx", name: "Bodo",      native: "बड़ो",        speech: "" },
  { code: "doi", name: "Dogri",     native: "डोगरी",      speech: "" },
  { code: "gu",  name: "Gujarati",  native: "ગુજરાતી",    speech: "gu-IN" },
  { code: "ks",  name: "Kashmiri",  native: "कॉशुर",      speech: "" },
  { code: "kok", name: "Konkani",   native: "कोंकणी",     speech: "" },
  { code: "mai", name: "Maithili",  native: "मैथिली",     speech: "" },
  { code: "ml",  name: "Malayalam", native: "മലയാളം",    speech: "ml-IN" },
  { code: "mni", name: "Manipuri",  native: "মৈতৈলোন্",   speech: "" },
  { code: "mr",  name: "Marathi",   native: "मराठी",      speech: "mr-IN" },
  { code: "ne",  name: "Nepali",    native: "नेपाली",     speech: "ne-NP" },
  { code: "or",  name: "Odia",      native: "ଓଡ଼ିଆ",       speech: "or-IN" },
  { code: "pa",  name: "Punjabi",   native: "ਪੰਜਾਬੀ",     speech: "pa-IN" },
  { code: "sa",  name: "Sanskrit",  native: "संस्कृतम्",   speech: "" },
  { code: "sat", name: "Santali",   native: "ᱥᱟᱱᱛᱟᱲᱤ",    speech: "" },
  { code: "sd",  name: "Sindhi",    native: "سنڌي",      speech: "" },
  { code: "ta",  name: "Tamil",     native: "தமிழ்",      speech: "ta-IN" },
  { code: "te",  name: "Telugu",    native: "తెలుగు",     speech: "te-IN" },
  { code: "ur",  name: "Urdu",      native: "اردو",      speech: "ur-IN" },
];

const CROPS = [
  { name: "Rice",      category: "cereals",    emoji: "🌾", color: "#f4f1e1" },
  { name: "Wheat",     category: "cereals",    emoji: "🌾", color: "#f7eed8" },
  { name: "Tomato",    category: "vegetables", emoji: "🍅", color: "#fdeaea" },
  { name: "Onion",     category: "vegetables", emoji: "🧅", color: "#f7efe2" },
  { name: "Cotton",    category: "cash_crops", emoji: "☁️", color: "#eef1f5" },
  { name: "Sugarcane", category: "cash_crops", emoji: "🎋", color: "#e8f4ea" },
  { name: "Potato",    category: "vegetables", emoji: "🥔", color: "#f5ecdf" },
  { name: "Maize",     category: "cereals",    emoji: "🌽", color: "#fbf3d6" },
];
const CATEGORIES = { cereals: "Cereals", vegetables: "Vegetables", cash_crops: "Cash crops", fruits: "Fruits", pulses: "Pulses", spices: "Spices", other: "Other" };
const QUALITIES = { premium: "Premium (Grade A)", standard: "Standard (Grade B)", fair: "Fair (Grade C)" };
const UNITS = ["kg", "quintal", "tonne"];
const BUYER_CATEGORIES = { retailer: "Retailer", wholesaler: "Wholesaler", company: "Agricultural company", consumer: "Consumer" };
const EQUIP_CATEGORIES = { seeds: "Seeds", fertilizers: "Fertilizers", tools: "Farming tools", irrigation: "Irrigation equipment", machinery: "Agricultural machinery", sprayers: "Sprayers", harvesting: "Harvesting equipment" };
const AUCTION_DURATIONS = [ { hours: 1, label: "1 hour" }, { hours: 6, label: "6 hours" }, { hours: 24, label: "1 day" }, { hours: 72, label: "3 days" }, { hours: 168, label: "7 days" } ];
const WALLET_LOW_BALANCE = 1000;
const WALLET_MAX_TOPUP = 500000;

const INDIAN_STATES = ["Andhra Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Odisha","Punjab","Rajasthan","Tamil Nadu","Telangana","Uttar Pradesh","Uttarakhand","West Bengal","Other"];

// Optional LLM for AgriBot. The key is typed on the AgriBot page and kept only in
// this browser tab (sessionStorage) — never written into the code.
const LLM_DEFAULT_MODEL = "claude-haiku-5-5";
