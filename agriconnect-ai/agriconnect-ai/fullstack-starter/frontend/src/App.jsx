import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ComingSoon from "./components/ComingSoon.jsx";
import Home from "./pages/Home.jsx";
import SystemStatus from "./pages/SystemStatus.jsx";
import NotFound from "./pages/NotFound.jsx";

// Each phase replaces a <ComingSoon> with the real page.
export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/status" element={<SystemStatus />} />
          <Route path="/about" element={<ComingSoon title="About AgriConnect AI" phase={2} />} />
          <Route path="/how-it-works" element={<ComingSoon title="How It Works" phase={2} />} />
          <Route path="/marketplace" element={<ComingSoon title="Marketplace" phase={6} />} />
          <Route path="/assistant" element={<ComingSoon title="AgriBot – Your Smart Farming Market Assistant" phase={8} />} />
          <Route path="/login" element={<ComingSoon title="Login" phase={4} />} />
          <Route path="/register" element={<ComingSoon title="Register" phase={4} />} />
          <Route path="/privacy" element={<ComingSoon title="Privacy Policy" phase={2} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
