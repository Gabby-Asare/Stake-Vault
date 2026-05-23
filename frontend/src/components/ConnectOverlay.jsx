import { useWallet } from "../hooks/useWallet";

export default function ConnectOverlay() {
  const { connect, isConnecting, error } = useWallet();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", textAlign: "center", animation: "fadeUp 0.4s ease" }}>
      {/* Giant logo */}
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none" style={{ marginBottom: 24 }}>
        <rect width="80" height="80" rx="20" fill="rgba(0,255,170,0.08)" />
        <path d="M20 56 L40 24 L60 56" stroke="#00ffaa" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        <circle cx="40" cy="24" r="5" fill="#00ffaa"/>
        <circle cx="40" cy="24" r="10" fill="none" stroke="rgba(0,255,170,0.3)" strokeWidth="1" />
      </svg>

      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 64, letterSpacing: "0.04em", lineHeight: 1, marginBottom: 12 }}>
        STAKE<span style={{ color: "var(--accent)" }}>VAULT</span>
      </h1>
      <p style={{ fontSize: 15, color: "var(--muted)", maxWidth: 400, lineHeight: 1.6, marginBottom: 8 }}>
        Stake your STK tokens and earn yield, tracked in real-time on-chain.
      </p>
      <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "rgba(107,122,141,0.6)", marginBottom: 40 }}>
        Solidity · Python · Polygon Mumbai
      </p>

      {/* Feature pills */}
      <div style={{ display: "flex", gap: 10, marginBottom: 40, flexWrap: "wrap", justifyContent: "center" }}>
        {["12% APY", "Live Rewards", "Auto-Compound", "ERC-20", "Non-Custodial"].map(f => (
          <span key={f} style={{ padding: "6px 14px", borderRadius: 99, border: "0.5px solid var(--border)", fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>
            {f}
          </span>
        ))}
      </div>

      <button onClick={connect} disabled={isConnecting} style={{
        padding: "16px 48px", borderRadius: "var(--radius)", border: "1px solid var(--accent)",
        background: "rgba(0,255,170,0.08)", color: "var(--accent)", cursor: "pointer",
        fontSize: 16, fontFamily: "var(--font-body)", fontWeight: 700, letterSpacing: "0.02em",
        boxShadow: "var(--glow)", transition: "all 0.2s",
      }}>
        {isConnecting ? "Connecting..." : "Connect MetaMask"}
      </button>

      {error && (
        <p style={{ marginTop: 16, fontSize: 13, color: "var(--danger)", fontFamily: "var(--font-mono)" }}>{error}</p>
      )}
    </div>
  );
}
