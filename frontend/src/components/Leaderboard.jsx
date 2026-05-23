import { useEffect, useState } from "react";
import { useWallet } from "../hooks/useWallet";

const API = "http://localhost:8000";

export default function Leaderboard() {
  const { address } = useWallet();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/leaderboard?limit=20`)
      .then(r => r.json())
      .then(d => setData(Array.isArray(d) ? d : []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  const short = (addr) => `${addr.slice(0, 8)}...${addr.slice(-6)}`;
  const isMe = (addr) => address?.toLowerCase() === addr?.toLowerCase();

  return (
    <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 28 }}>
      <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 20 }}>
        Top Stakers <span style={{ color: "var(--accent)", fontSize: 9 }}>PYTHON API</span>
      </p>

      {loading ? (
        <p style={{ textAlign: "center", padding: "32px 0", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--muted)" }}>Loading...</p>
      ) : data.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0" }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>Leaderboard requires Python backend</p>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "rgba(107,122,141,0.5)" }}>cd backend && uvicorn main:app --reload</p>
        </div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Rank", "Address", "Staked (STK)", "Total Claimed (STK)"].map(h => (
                <th key={h} style={{ textAlign: h === "Rank" ? "center" : "left", padding: "8px 16px", fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: "0.5px solid var(--border)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={row.address} style={{
                background: isMe(row.address) ? "rgba(0,255,170,0.05)" : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                borderLeft: isMe(row.address) ? "2px solid var(--accent)" : "2px solid transparent",
              }}>
                <td style={{ padding: "12px 16px", textAlign: "center" }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : (
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--muted)" }}>#{i + 1}</span>
                  )}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: isMe(row.address) ? "var(--accent)" : "var(--text)" }}>
                    {short(row.address)} {isMe(row.address) && <span style={{ fontSize: 10, color: "var(--accent)", marginLeft: 6 }}>YOU</span>}
                  </span>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text)", fontWeight: 500 }}>
                  {row.staked.toLocaleString()}
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--accent2)" }}>
                  {row.total_claimed.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
