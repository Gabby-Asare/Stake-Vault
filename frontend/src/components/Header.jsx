import { useWallet } from "../hooks/useWallet";
import { fmt } from "../utils/format";

export default function Header() {
  const { address, isConnecting, connect, disconnect, txLoading } = useWallet();

  const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : null;

  return (
    <header style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "16px 32px", borderBottom: "0.5px solid var(--border)",
      background: "rgba(8,12,16,0.95)", backdropFilter: "blur(12px)",
      position: "sticky", top: 0, zIndex: 100,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Logo mark */}
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx="8" fill="rgba(0,255,170,0.1)" />
          <path d="M8 22 L16 10 L24 22" stroke="#00ffaa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <circle cx="16" cy="10" r="2" fill="#00ffaa"/>
        </svg>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 22, letterSpacing: "0.05em", color: "var(--text)" }}>
          STAKE<span style={{ color: "var(--accent)" }}>VAULT</span>
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {txLoading && (
          <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--accent)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", display: "inline-block", animation: "pulse-dot 1s infinite" }} />
            TX PENDING
          </span>
        )}

        {address ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)", padding: "6px 12px", background: "var(--bg3)", borderRadius: "var(--radius-sm)", border: "0.5px solid var(--border)" }}>
              {short}
            </span>
            <button onClick={disconnect} style={{
              padding: "6px 14px", borderRadius: "var(--radius-sm)", border: "0.5px solid var(--border)",
              background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 12, fontFamily: "var(--font-body)",
            }}>
              Disconnect
            </button>
          </div>
        ) : (
          <button onClick={connect} disabled={isConnecting} style={{
            padding: "8px 20px", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent)",
            background: "rgba(0,255,170,0.08)", color: "var(--accent)", cursor: "pointer",
            fontSize: 13, fontFamily: "var(--font-body)", fontWeight: 600,
            transition: "all 0.15s",
          }}>
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}
      </div>
    </header>
  );
}
