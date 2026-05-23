import { useWallet } from "../hooks/useWallet";
import { fmt } from "../utils/format";

function Stat({ label, value, accent }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0, padding: "0 32px" }}>
      <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
      <span style={{ fontSize: 13, fontFamily: "var(--font-mono)", fontWeight: 500, color: accent ? "var(--accent)" : "var(--text)" }}>{value}</span>
    </div>
  );
}

export default function ProtocolBanner() {
  const { protocolStats, address } = useWallet();

  if (!address) return null;

  const { totalStaked, totalStakers, apy } = protocolStats;
  const apyPct = (apy / 100).toFixed(2);
  const tvl = fmt(totalStaked);

  // Duplicate for infinite scroll effect
  const items = (
    <>
      <Stat label="TVL" value={`${tvl} STK`} />
      <span style={{ color: "var(--border)", flexShrink: 0 }}>·</span>
      <Stat label="APY" value={`${apyPct}%`} accent />
      <span style={{ color: "var(--border)", flexShrink: 0 }}>·</span>
      <Stat label="Stakers" value={totalStakers} />
      <span style={{ color: "var(--border)", flexShrink: 0 }}>·</span>
      <Stat label="Network" value="Polygon Mumbai" />
      <span style={{ color: "var(--border)", flexShrink: 0 }}>·</span>
      <Stat label="Token" value="STK" />
      <span style={{ color: "var(--border)", flexShrink: 0 }}>·</span>
    </>
  );

  return (
    <div style={{
      borderBottom: "0.5px solid var(--border)",
      background: "var(--bg2)",
      overflow: "hidden",
      height: 36,
      display: "flex",
      alignItems: "center",
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        animation: "ticker 24s linear infinite",
        whiteSpace: "nowrap",
      }}>
        {items}{items}
      </div>
    </div>
  );
}
