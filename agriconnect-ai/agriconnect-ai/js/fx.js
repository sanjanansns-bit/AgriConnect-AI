/* =========================================================
   fx.js — 3D effects (pure CSS + JavaScript, works offline):
   • 3D tilt: cards lean toward the mouse with a light glare
   • 3D reveal: sections rotate up into place as you scroll
   • Count-up numbers for statistics
   • Hero parallax: layers move at different depths
   Turned off automatically for touch screens and for people who
   choose "reduce motion" in their device settings.
   ========================================================= */
const FX = {
  reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  finePointer: window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  TILT_SELECTOR: "[data-tilt], .product-card, .stat-card, .tilt-card",

  init() {
    if (!this.reduced && this.finePointer) {
      document.addEventListener("pointermove", (e) => this.onMove(e), { passive: true });
      document.addEventListener("pointerout", (e) => this.onOut(e), { passive: true });
    }
    this.io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      if (en.target.dataset.count !== undefined) this.countUp(en.target);
      this.io.unobserve(en.target);
    }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }) : null;
    // Watch for pages being drawn, then wire up new elements
    new MutationObserver(() => this.scan()).observe(document.getElementById("app"), { childList: true, subtree: true });
    this.scan();
  },

  scan() {
    document.querySelectorAll(".reveal:not([data-fx]), [data-count]:not([data-fx])").forEach((el) => {
      el.dataset.fx = "1";
      if (this.io && !this.reduced) this.io.observe(el);
      else { el.classList.add("in"); if (el.dataset.count !== undefined) el.textContent = Number(el.dataset.count).toLocaleString("en-IN"); }
    });
  },

  onMove(e) {
    // hero parallax
    const hero = e.target.closest && e.target.closest(".hero3d");
    if (hero) {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      hero.style.setProperty("--px", x.toFixed(3));
      hero.style.setProperty("--py", y.toFixed(3));
    }
    const card = e.target.closest && e.target.closest(this.TILT_SELECTOR);
    if (!card || card.closest(".modal")) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const max = Number(card.dataset.tilt || 7);
    card.style.setProperty("--rx", ((0.5 - y) * max).toFixed(2) + "deg");
    card.style.setProperty("--ry", ((x - 0.5) * max).toFixed(2) + "deg");
    card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    card.classList.add("tilting");
  },
  onOut(e) {
    const card = e.target.closest && e.target.closest(this.TILT_SELECTOR);
    if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
    card.classList.remove("tilting");
    card.style.removeProperty("--rx"); card.style.removeProperty("--ry");
  },

  countUp(el) {
    const target = Number(el.dataset.count) || 0;
    if (this.reduced || target === 0) { el.textContent = target.toLocaleString("en-IN"); return; }
    const start = performance.now(), dur = 1100;
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-IN");
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};
document.addEventListener("DOMContentLoaded", () => FX.init());
