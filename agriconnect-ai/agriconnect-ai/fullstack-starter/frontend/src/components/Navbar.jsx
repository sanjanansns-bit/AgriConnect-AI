import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/assistant", label: "AI Assistant" },
];

// Phase 9 replaces this with the full language system (all 22 languages listed,
// English / Kannada / Hindi working). For now it only remembers the choice.
const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "hi", label: "हिन्दी" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("agri_lang") || "en"; } catch { return "en"; }
  });

  function changeLanguage(e) {
    setLang(e.target.value);
    try { localStorage.setItem("agri_lang", e.target.value); } catch { /* storage blocked */ }
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark" aria-hidden="true">🌾</span>
          AgriConnect <span className="ai">AI</span>
        </Link>

        <button
          className="menu-toggle"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "✕" : "☰"}
        </button>

        <nav className={`nav-menu ${open ? "open" : ""}`} aria-label="Main">
          <div className="nav-menu-inner">
            <ul className="nav-links">
              {LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} onClick={() => setOpen(false)}>
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="nav-actions">
              <select className="lang-select" value={lang} onChange={changeLanguage} aria-label="Language">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
              <Link to="/login" className="btn btn-outline" onClick={() => setOpen(false)}>Login</Link>
              <Link to="/register" className="btn btn-primary" onClick={() => setOpen(false)}>Register</Link>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
