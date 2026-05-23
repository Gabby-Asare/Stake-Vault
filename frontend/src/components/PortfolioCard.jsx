import { useEffect, useState } from "react";
import { useWallet } from "../hooks/useWallet";
import { fmt, fmtShort } from "../utils/format";
import { ethers } from "ethers";

const API = "http://localhost:8000";

const StatRow = ({ label, value, accent }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "0.5px solid var(--border)" }}>
    <span style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>{label}</span>
    <span style={{ fontSize: 14, fontFamily: "var(--font-mono)", fontWeight: 500, color: accent ? "var(--accent)" : "var(--text)" }}>{value}</span>
  </div>
);

export default function PortfolioCard() {
  const { address, stakeInfo, tokenBalance, protocolStats } = useWallet();
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (!address) return;
    fetch(`${API}/user/${address}`)
      .then(r => r.json())
      .then(setAnalytics)
      .catch(() => {});
  }, [address]);

  const staked = stakeInfo?.amount ?? 0n;
  const claimed = stakeInfo?.totalClaimed ?? 0n;
  const pending = stakeInfo?.pendingRewards ?? 0n;
  const apy = ((protocolStats?.apy ?? 0) / 100).toFixed(2);
  const stakedAt = stakeInfo?.stakedAt ? new Date(Number(stakeInfo.stakedAt) * 1000) : null;
  const daysStaked = stakedAt ? Math.floor((Date.now() - stakedAt) / 86400000) : 0;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

      {/* Position overview */}
      <div style={{ background: "var(--bg2)", border: "0.5px solid rgba(0,255,170,0.2)", borderRadius: "var(--radius)", padding: 28, animation: "fadeUp 0.3s ease" }}>
        <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 20 }}>Position Overview</p>

        <div style={{ marginBottom: 24 }}>
          <p style={{ fontFamily: "var(--font-display)", fontSize: 56, color: "var(--accent)", lineHeight: 1 }}>
            {fmtShort(staked)}
          </p>
          <p style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: "var(--muted)", marginTop: 4 }}>STK staked</p>
        </div>

        <StatRow label="Wallet Balance" value={`${fmtShort(tokenBalance)} STK`} />
        <StatRow label="Pending Rewards" value={`${fmtShort(pending)} STK`} accent />
        <StatRow label="Total Claimed" value={`${fmtShort(claimed)} STK`} />
        <StatRow label="Staking Since" value={stakedAt ? stakedAt.toLocaleDateString() : "—"} />
        <StatRow label="Days Active" value={daysStaked > 0 ? `${daysStaked} days` : "—"} />
        <StatRow label="Current APY" value={`${apy}%`} accent />
      </div>

      {/* Python analytics */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 24, animation: "fadeUp 0.3s ease 0.1s both" }}>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 20 }}>
            Reward Projections <span style={{ color: "var(--accent)", fontSize: 9 }}>PYTHON API</span>
          </p>

          {analytics ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                { label: "Daily", value: analytics.daily_reward },
                { label: "Weekly", value: analytics.weekly_reward },
                { label: "Monthly", value: analytics.monthly_reward },
                { label: "Annual", value: analytics.annual_reward },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: "var(--bg3)", borderRadius: "var(--radius-sm)", padding: "14px 16px", border: "0.5px solid var(--border)" }}>
                  <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", marginBottom: 4 }}>{label}</p>
                  <p style={{ fontSize: 18, fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--accent)" }}>
                    {parseFloat(value).toFixed(4)}
                  </p>
                  <p style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>STK</p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>
                {staked === 0n ? "Stake tokens to see projections" : "Start Python backend for analytics"}
              </p>
              <p style={{ fontSize: 11, color: "rgba(107,122,141,0.6)", marginTop: 8, fontFamily: "var(--font-mono)" }}>
                cd backend && uvicorn main:app --reload
              </p>
            </div>
          )}
        </div>

        <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 24, animation: "fadeUp 0.3s ease 0.2s both" }}>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}>Protocol Share</p>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1, height: 8, background: "var(--bg3)", borderRadius: 4, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 4, background: "linear-gradient(90deg, var(--accent), var(--accent2))",
                width: `${protocolStats.totalStaked > 0n ? Math.min((Number(staked) / Number(protocolStats.totalStaked)) * 100, 100).toFixed(1) : 0}%`,
                transition: "width 0.5s ease",
              }} />
            </div>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, color: "var(--accent)", minWidth: 48 }}>
              {protocolStats.totalStaked > 0n
                ? `${((Number(staked) / Number(protocolStats.totalStaked)) * 100).toFixed(2)}%`
                : "0%"}
            </span>
          </div>
          <p style={{ fontSize: 11, color: "var(--muted)", fontFamily: "var(--font-mono)", marginTop: 8 }}>
            of {fmtShort(protocolStats.totalStaked)} STK total staked
          </p>
        </div>
      </div>
    </div>
  );
}
