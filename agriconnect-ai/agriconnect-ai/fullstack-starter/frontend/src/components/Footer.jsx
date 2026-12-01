import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>🌾 AgriConnect AI</h4>
            <p>Empowering farmers to sell directly to buyers through transparent, competitive bidding.</p>
            <p style={{ fontSize: "0.85rem" }}>Farmer registration is always free.</p>
          </div>
          <div>
            <h4>Platform</h4>
            <ul>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/marketplace">Marketplace</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/status">System Status</Link></li>
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li><a href="mailto:support@agriconnect.example">Contact</a></li>
              <li><Link to="/assistant">Help from AgriBot</Link></li>
              <li><Link to="/privacy">Privacy</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} AgriConnect AI — hackathon prototype. Wallet payments are simulated; no real money is used.
        </div>
      </div>
    </footer>
  );
}
