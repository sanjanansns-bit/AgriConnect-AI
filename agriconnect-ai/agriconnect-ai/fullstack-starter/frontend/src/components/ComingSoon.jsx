import { Link } from "react-router-dom";

// Temporary page used until the real page is built in its phase.
export default function ComingSoon({ title, phase }) {
  return (
    <section className="container page-header fade-up">
      <span className="eyebrow">Under construction</span>
      <h1>{title}</h1>
      <div className="card" style={{ maxWidth: 560 }}>
        <p>This page is built in <strong>Phase {phase}</strong> of the development plan.</p>
        <Link to="/status" className="btn btn-outline">Check system status</Link>
      </div>
    </section>
  );
}
