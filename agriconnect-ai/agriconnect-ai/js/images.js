/* =========================================================
   images.js — real photographs used across the website.
   All photos are free to use under the Unsplash License
   (https://unsplash.com/license) and load from images.unsplash.com.
   They need an internet connection. If a photo cannot load (offline),
   the site automatically shows a crop illustration instead.
   To use your own photo: replace the id, or put a file in an "img"
   folder and use its path, e.g. "img/tomato.jpg".
   ========================================================= */
const PHOTOS = {
  // crops
  Tomato:    { id: "1566383444833-43afb88e5dc9", alt: "Fresh red tomatoes" },
  Onion:     { id: "1681758442447-f36ed14c0a8a", alt: "Pile of red onions" },
  Rice:      { id: "1753018302272-282d3ea2c430", alt: "Green paddy field" },
  Wheat:     { id: "1786241455839-d39081f9efd0", alt: "Golden wheat stalks" },
  Cotton:    { id: "1616431101491-554c0932ea40", alt: "Cotton stem with white bolls" },
  Sugarcane: { id: "1775619427924-16ff07cf2f2e", alt: "Tall green sugarcane field" },
  Potato:    { id: "1609161307645-3ad8d7cafb55", alt: "Freshly harvested potatoes" },
  Maize:     { id: "1757332914764-ca5a484c5fe1", alt: "Fresh corn on the cob" },
  // scenes
  farmerOxen:   { id: "1620901433789-1d2f85a93653", alt: "Farmer ploughing a field with oxen" },
  riceHarvest:  { id: "1530507629858-e4977d30e9e0", alt: "Woman harvesting rice" },
  fieldWork:    { id: "1633410195091-bd66114cef5f", alt: "People working in a field" },
  planting:     { id: "1761634373241-5abcfcaa0c39", alt: "Farm workers planting crops" },
  seedlingHand: { id: "1590682680695-43b964a3ae17", alt: "Hands planting a seedling in soil" },
  tractor:      { id: "1761839257961-4dce65b72d99", alt: "Tractor harvesting crops" },
  market:       { id: "1583440772344-edd2e043742c", alt: "Vegetables on display at a market" },
  irrigation:   { id: "1743742566156-f1745850281a", alt: "Field irrigated with sprinklers" },
  sprouts:      { id: "1466692476868-aef1dfb1e735", alt: "Young plant sprouts" },
  sugarHarvest: { id: "1794392390016-7c5bbd651496", alt: "Farmer harvesting sugarcane" },
};

// Equipment category -> photo
const EQUIP_PHOTOS = { seeds: "sprouts", fertilizers: "seedlingHand", tools: "fieldWork", irrigation: "irrigation", machinery: "tractor", sprayers: "planting", harvesting: "sugarHarvest" };

const Img = {
  url(key, w = 700) {
    const p = PHOTOS[key];
    if (!p) return "";
    if (p.src) return p.src; // local file option
    return `https://images.unsplash.com/photo-${p.id}?auto=format&fit=crop&w=${w}&q=70`;
  },
  alt(key) { return (PHOTOS[key] && PHOTOS[key].alt) || ""; },
  // <img> with automatic illustrated fallback (data-fallback = emoji)
  tag(key, { w = 700, cls = "", emoji = "🌱", bg = "#e8f4ea", eager = false } = {}) {
    const src = Img.url(key, w);
    if (!src) return `<div class="${cls} img-fallback" style="background:${bg}">${emoji}</div>`;
    return `<img class="${cls}" src="${src}" alt="${UI.esc(Img.alt(key))}" ${eager ? "" : 'loading="lazy"'} data-fallback="${emoji}" data-bg="${bg}">`;
  },
  // CSS background with a gradient overlay (used for hero / banners)
  bg(key, w = 1600, overlay = "linear-gradient(120deg, rgba(10,36,22,.92), rgba(18,50,31,.72) 55%, rgba(18,50,31,.35))") {
    const src = Img.url(key, w);
    return src ? `background-image:${overlay}, url('${src}')` : `background-image:${overlay}`;
  },
};

// If any photo fails to load (offline / blocked), swap it for an illustration
document.addEventListener("error", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLImageElement) || !el.dataset.fallback) return;
  const d = document.createElement("div");
  d.className = el.className + " img-fallback";
  d.style.background = el.dataset.bg || "#e8f4ea";
  d.setAttribute("role", "img");
  d.setAttribute("aria-label", el.alt);
  d.textContent = el.dataset.fallback;
  el.replaceWith(d);
}, true);
