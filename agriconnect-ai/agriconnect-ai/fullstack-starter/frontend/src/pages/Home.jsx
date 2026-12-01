import { Link } from "react-router-dom";

// Phase 1 homepage: hero only. Phase 2 adds every landing page section.
const SAMPLE_TICKER = [
  { crop: "Tomato", market: "Kolar", price: "₹1,850 / quintal" },
  { crop: "Onion", market: "Hubballi", price: "₹2,400 / quintal" },
  { crop: "Rice", market: "Mandya", price: "₹3,100 / quintal" },
];

export default function Home() {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="fade-up">
          <span className="eyebrow">Farmer-to-market direct trading</span>
          <h1>Empowering Farmers. Connecting Markets. Creating Better Opportunities.</h1>
          <p className="lead">
            Sell directly to buyers, receive competitive bids, discover better market prices,
            and grow your agricultural business with AI.
          </p>
          <div className="hero-actions">
            <Link to="/register?role=farmer" className="btn btn-primary">Join as Farmer</Link>
            <Link to="/register?role=buyer" className="btn btn-gold">Join as Buyer</Link>
            <Link to="/marketplace" className="btn btn-outline">Explore Marketplace</Link>
          </div>
        </div>

        <div className="card ticker-card fade-up" style={{ animationDelay: "0.1s" }}>
          <h3>
            Market snapshot
            <span className="badge badge-demo">Sample data</span>
          </h3>
          {SAMPLE_TICKER.map((row) => (
            <div className="ticker-row" key={row.crop}>
              <span><strong>{row.crop}</strong> · {row.market}</span>
              <span className="ticker-price">{row.price}</span>
            </div>
          ))}
          <p className="status-detail" style={{ marginTop: 12, marginBottom: 0 }}>
            Illustrative prices only — not live market data.
          </p>
        </div>
      </div>
    </section>
  );
}
