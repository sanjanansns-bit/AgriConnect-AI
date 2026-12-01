import { useEffect, useState } from "react";
import { API_URL, createSocket, getHealth } from "../services/api.js";

// Phase 1 test page: proves Frontend -> Backend -> MySQL and real-time sockets all work.
function StatusBadge({ state }) {
  if (state === "ok") return <span className="badge badge-ok">✓ Working</span>;
  if (state === "error") return <span className="badge badge-error">✕ Problem</span>;
  return <span className="badge badge-wait">… Checking</span>;
}

export default function SystemStatus() {
  const [health, setHealth] = useState(null);
  const [backendState, setBackendState] = useState("wait");
  const [backendError, setBackendError] = useState("");
  const [socketState, setSocketState] = useState("wait");
  const [socketDetail, setSocketDetail] = useState("");

  useEffect(() => {
    getHealth()
      .then((data) => { setHealth(data); setBackendState("ok"); })
      .catch((err) => {
        setBackendState("error");
        setBackendError(`Cannot reach ${API_URL}. Is the backend running? (${err.message})`);
      });

    const socket = createSocket();
    const timer = setTimeout(() => {
      setSocketState((s) => (s === "wait" ? "error" : s));
      setSocketDetail((d) => d || "No reply from the live server within 6 seconds.");
    }, 6000);

    socket.on("connect", () => socket.emit("ping:check", { sentAt: Date.now() }));
    socket.on("pong:check", (msg) => {
      setSocketState("ok");
      setSocketDetail(`Round trip: ${Date.now() - msg.echo.sentAt} ms`);
    });
    socket.on("connect_error", (err) => {
      setSocketState("error");
      setSocketDetail(err.message);
    });

    return () => { clearTimeout(timer); socket.disconnect(); };
  }, []);

  const dbState = !health ? (backendState === "error" ? "error" : "wait") : health.database;

  return (
    <section className="container page-header fade-up">
      <span className="eyebrow">Phase 1 check</span>
      <h1>System Status</h1>
      <p className="lead" style={{ color: "var(--muted)" }}>
        If all four rows show “Working”, Phase 1 is complete.
      </p>

      <div className="card" style={{ maxWidth: 720 }}>
        <ul className="status-list">
          <li>
            <div><strong>Frontend (React)</strong><div className="status-detail">You are seeing this page</div></div>
            <StatusBadge state="ok" />
          </li>
          <li>
            <div>
              <strong>Backend (FastAPI)</strong>
              <div className="status-detail">{backendError || API_URL}</div>
            </div>
            <StatusBadge state={backendState} />
          </li>
          <li>
            <div>
              <strong>Database (MySQL)</strong>
              <div className="status-detail">{health?.database_message || "Waiting for backend…"}</div>
            </div>
            <StatusBadge state={dbState} />
          </li>
          <li>
            <div>
              <strong>Live server (Socket.IO)</strong>
              <div className="status-detail">{socketDetail || "Connecting…"}</div>
            </div>
            <StatusBadge state={socketState} />
          </li>
        </ul>
        {health && (
          <p className="status-detail" style={{ marginTop: 16, marginBottom: 0 }}>
            AI mode: {health.ai_mode} · Demo OTP: {health.demo_otp_mode ? "on" : "off"}
          </p>
        )}
      </div>
    </section>
  );
}
