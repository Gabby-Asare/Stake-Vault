import { useState } from "react";
import Header from "./components/Header";
import ProtocolBanner from "./components/ProtocolBanner";
import StakePanel from "./components/StakePanel";
import PortfolioCard from "./components/PortfolioCard";
import RewardsChart from "./components/RewardsChart";
import Leaderboard from "./components/Leaderboard";
import ConnectOverlay from "./components/ConnectOverlay";
import { useWallet } from "./hooks/useWallet";

export default function App() {
  const { address } = useWallet();
  const [tab, setTab] = useState("stake");

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header />
      <ProtocolBanner />

      <main style={{ flex: 1, maxWidth: 1200, margin: "0 auto", width: "100%", padding: "32px 24px 64px" }}>
        {!address ? (
          <ConnectOverlay />
        ) : (
          <>
            {/* Tab nav */}
            <div style={{ display: "flex", gap: 4, marginBottom: 32, background: "var(--bg2)", borderRadius: "var(--radius-sm)", padding: 4, width: "fit-content", border: "0.5px solid var(--border)" }}>
              {[["stake", "Stake / Unstake"], ["portfolio", "Portfolio"], ["analytics", "Analytics"], ["leaderboard", "Leaderboard"]].map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)} style={{
                  padding: "8px 20px", borderRadius: 6, border: "none", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 500, transition: "all 0.15s",
                  background: tab === key ? "var(--accent)" : "transparent",
                  color: tab === key ? "#000" : "var(--muted)",
                }}>
                  {label}
                </button>
              ))}
            </div>

            {tab === "stake" && <StakePanel />}
            {tab === "portfolio" && <PortfolioCard />}
            {tab === "analytics" && <RewardsChart />}
            {tab === "leaderboard" && <Leaderboard />}
          </>
        )}
      </main>

      <footer style={{ textAlign: "center", padding: "16px 24px", color: "var(--muted)", fontSize: 12, fontFamily: "var(--font-mono)", borderTop: "0.5px solid var(--border)" }}>
        STAKING_DASHBOARD_v1 · Polygon Mumbai · Built with Solidity + Python + React
      </footer>
    </div>
  );
}
