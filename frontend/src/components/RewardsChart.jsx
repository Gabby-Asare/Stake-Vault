import { useEffect, useState } from "react";
import { useWallet } from "../hooks/useWallet";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const API = "http://localhost:8000";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--bg3)", border: "0.5px solid var(--border)", borderRadius: 8, padding: "10px 14px" }}>
      <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", marginBottom: 6 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: p.color }}>
          {p.name}: {parseFloat(p.value).toFixed(4)} STK
        </p>
      ))}
    </div>
  );
};

export default function RewardsChart() {
  const { address } = useWallet();
  const [data, setData] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [principal, setPrincipal] = useState(1000);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!address) return;
    setLoading(true);
    fetch(`${API}/projections/${address}?days=365`)
      .then(r => r.json())
      .then(pts => {
        setData(pts.map(p => ({
          date: p.date,
          days: p.days,
          simple: parseFloat(p.simple_rewards.toFixed(4)),
          compound: parseFloat(p.compound_rewards.toFixed(4)),
        })));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [address]);

  useEffect(() => {
    fetch(`${API}/apy/scenarios?principal=${principal}`)
      .then(r => r.json())
      .then(d => setScenarios(d.scenarios || []))
      .catch(() => {});
  }, [principal]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Main chart */}
      <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            Reward Projections — 1 Year <span style={{ color: "var(--accent)", fontSize: 9 }}>PYTHON API</span>
          </p>
          <div style={{ display: "flex", gap: 16 }}>
            <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--accent)", display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 12, height: 2, background: "var(--accent)", display: "inline-block" }} />
              Simple
            </span>
            <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--accent2)", display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 12, height: 2, background: "var(--accent2)", display: "inline-block" }} />
              Compound (30d)
            </span>
          </div>
        </div>

        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="simpleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ffaa" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#00ffaa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00c8ff" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#00c8ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fill: "#6b7a8d", fontSize: 10, fontFamily: "DM Mono" }} tickLine={false} axisLine={false} interval={3} />
              <YAxis tick={{ fill: "#6b7a8d", fontSize: 10, fontFamily: "DM Mono" }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="simple" name="Simple" stroke="#00ffaa" strokeWidth={2} fill="url(#simpleGrad)" dot={false} />
              <Area type="monotone" dataKey="compound" name="Compound" stroke="#00c8ff" strokeWidth={2} fill="url(#compGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
            <p style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>
              {loading ? "Loading projections..." : "Stake tokens & start Python backend to see chart"}
            </p>
            <p style={{ fontSize: 11, color: "rgba(107,122,141,0.5)", fontFamily: "var(--font-mono)" }}>cd backend && uvicorn main:app --reload</p>
          </div>
        )}
      </div>

      {/* APY scenarios table */}
      <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>APY Scenarios</p>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>Principal:</span>
            <input type="number" value={principal} onChange={e => setPrincipal(e.target.value)}
              style={{ width: 100, padding: "4px 10px", borderRadius: "var(--radius-sm)", background: "var(--bg3)", border: "0.5px solid var(--border)", color: "var(--text)", fontFamily: "var(--font-mono)", fontSize: 13 }}
            />
            <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>STK</span>
          </div>
        </div>

        {scenarios.length > 0 ? (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["APY", "Daily", "Weekly", "Monthly", "Annual"].map(h => (
                  <th key={h} style={{ textAlign: "right", padding: "8px 12px", fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: "0.5px solid var(--border)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--warn)", textAlign: "right", fontWeight: 500 }}>{s.apy_percent}%</td>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text)", textAlign: "right" }}>{s.daily}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text)", textAlign: "right" }}>{s.weekly}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text)", textAlign: "right" }}>{s.monthly}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--accent)", textAlign: "right", fontWeight: 500 }}>{s.annual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)", textAlign: "center", padding: "24px 0" }}>
            Python backend required for scenario analysis
          </p>
        )}
      </div>
    </div>
  );
}
