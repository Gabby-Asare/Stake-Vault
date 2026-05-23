import { useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../hooks/useWallet";
import { fmt, fmtShort } from "../utils/format";

const Card = ({ children, style }) => (
  <div style={{ background: "var(--bg2)", border: "0.5px solid var(--border)", borderRadius: "var(--radius)", padding: 24, ...style }}>
    {children}
  </div>
);

const Label = ({ children }) => (
  <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
    {children}
  </p>
);

export default function StakePanel() {
  const { stakeInfo, tokenBalance, allowance, protocolStats, stake, unstake, claim, emergencyWithdraw, approve, txLoading, error, txHash } = useWallet();
  const [stakeAmt, setStakeAmt] = useState("");
  const [unstakeAmt, setUnstakeAmt] = useState("");
  const [mode, setMode] = useState("stake"); // stake | unstake

  const stakedBal = stakeInfo?.amount ?? 0n;
  const pending = stakeInfo?.pendingRewards ?? 0n;
  const apyPct = ((protocolStats?.apy ?? 0) / 100).toFixed(2);

  const needsApproval = stakeAmt && allowance < ethers.parseEther(stakeAmt || "0");

  async function handleStake() {
    if (!stakeAmt) return;
    const parsed = ethers.parseEther(stakeAmt);
    if (needsApproval) {
      await approve(parsed);
    } else {
      await stake(parsed);
      setStakeAmt("");
    }
  }

  async function handleUnstake() {
    if (!unstakeAmt) return;
    await unstake(ethers.parseEther(unstakeAmt));
    setUnstakeAmt("");
  }

  const dailyReward = stakedBal > 0n
    ? fmt((stakedBal * BigInt(Math.floor(apyPct * 100)) / 10000n / 365n))
    : "0";

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

      {/* Left — Action panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Mode tabs */}
        <Card>
          <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "var(--bg3)", borderRadius: "var(--radius-sm)", padding: 3 }}>
            {["stake", "unstake"].map(m => (
              <button key={m} onClick={() => setMode(m)} style={{
                flex: 1, padding: "8px 0", borderRadius: 6, border: "none", cursor: "pointer",
                fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 600, transition: "all 0.15s", textTransform: "capitalize",
                background: mode === m ? (m === "unstake" ? "var(--warn)" : "var(--accent)") : "transparent",
                color: mode === m ? "#000" : "var(--muted)",
              }}>
                {m}
              </button>
            ))}
          </div>

          {mode === "stake" ? (
            <>
              <Label>Amount to Stake</Label>
              <div style={{ position: "relative", marginBottom: 12 }}>
                <input
                  type="number" min="0" placeholder="0.00"
                  value={stakeAmt} onChange={e => setStakeAmt(e.target.value)}
                  style={{
                    width: "100%", padding: "14px 80px 14px 16px", borderRadius: "var(--radius-sm)",
                    background: "var(--bg3)", border: "0.5px solid var(--border)", color: "var(--text)",
                    fontSize: 18, fontFamily: "var(--font-mono)", outline: "none",
                  }}
                />
                <button onClick={() => setStakeAmt(ethers.formatEther(tokenBalance))} style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  padding: "4px 10px", borderRadius: 4, border: "0.5px solid var(--border-accent)",
                  background: "transparent", color: "var(--accent)", cursor: "pointer", fontSize: 11,
                  fontFamily: "var(--font-mono)", fontWeight: 500,
                }}>MAX</button>
              </div>
              <p style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-mono)", marginBottom: 16 }}>
                Wallet: {fmtShort(tokenBalance)} STK
              </p>
              <button onClick={handleStake} disabled={txLoading || !stakeAmt} style={{
                width: "100%", padding: 14, borderRadius: "var(--radius-sm)", border: "none",
                background: needsApproval ? "var(--accent2)" : "var(--accent)", color: "#000",
                fontSize: 14, fontWeight: 700, cursor: txLoading ? "not-allowed" : "pointer",
                fontFamily: "var(--font-body)", opacity: (!stakeAmt || txLoading) ? 0.5 : 1, transition: "opacity 0.15s",
              }}>
                {txLoading ? "⟳ Processing..." : needsApproval ? "Approve STK" : "Stake Tokens"}
              </button>
            </>
          ) : (
            <>
              <Label>Amount to Unstake</Label>
              <div style={{ position: "relative", marginBottom: 12 }}>
                <input
                  type="number" min="0" placeholder="0.00"
                  value={unstakeAmt} onChange={e => setUnstakeAmt(e.target.value)}
                  style={{
                    width: "100%", padding: "14px 80px 14px 16px", borderRadius: "var(--radius-sm)",
                    background: "var(--bg3)", border: "0.5px solid var(--border)", color: "var(--text)",
                    fontSize: 18, fontFamily: "var(--font-mono)", outline: "none",
                  }}
                />
                <button onClick={() => setUnstakeAmt(ethers.formatEther(stakedBal))} style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  padding: "4px 10px", borderRadius: 4, border: "0.5px solid rgba(255,184,48,0.3)",
                  background: "transparent", color: "var(--warn)", cursor: "pointer", fontSize: 11,
                  fontFamily: "var(--font-mono)", fontWeight: 500,
                }}>MAX</button>
              </div>
              <p style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-mono)", marginBottom: 16 }}>
                Staked: {fmtShort(stakedBal)} STK
              </p>
              <button onClick={handleUnstake} disabled={txLoading || !unstakeAmt} style={{
                width: "100%", padding: 14, borderRadius: "var(--radius-sm)", border: "none",
                background: "var(--warn)", color: "#000",
                fontSize: 14, fontWeight: 700, cursor: txLoading ? "not-allowed" : "pointer",
                fontFamily: "var(--font-body)", opacity: (!unstakeAmt || txLoading) ? 0.5 : 1, transition: "opacity 0.15s",
              }}>
                {txLoading ? "⟳ Processing..." : "Unstake Tokens"}
              </button>
            </>
          )}

          {error && (
            <p style={{ marginTop: 12, fontSize: 12, color: "var(--danger)", fontFamily: "var(--font-mono)", wordBreak: "break-all" }}>
              ✗ {error}
            </p>
          )}
          {txHash && (
            <p style={{ marginTop: 12, fontSize: 12, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>
              ✓ TX: {txHash.slice(0, 20)}...
            </p>
          )}
        </Card>

        {/* Emergency withdraw */}
        <Card>
          <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12, lineHeight: 1.5 }}>
            <span style={{ color: "var(--danger)", fontWeight: 600 }}>Emergency Withdraw</span> — returns your principal immediately. Any accrued rewards are forfeited.
          </p>
          <button onClick={emergencyWithdraw} disabled={txLoading || stakedBal === 0n} style={{
            width: "100%", padding: 12, borderRadius: "var(--radius-sm)",
            border: "0.5px solid rgba(255,77,109,0.4)", background: "transparent", color: "var(--danger)",
            fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)",
            opacity: stakedBal === 0n ? 0.4 : 1,
          }}>
            Emergency Withdraw
          </button>
        </Card>
      </div>

      {/* Right — Stats */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Current position */}
        <Card style={{ borderColor: "rgba(0,255,170,0.15)" }}>
          <Label>Your Position</Label>
          <p style={{ fontFamily: "var(--font-display)", fontSize: 48, color: "var(--accent)", lineHeight: 1, marginBottom: 4 }}>
            {fmtShort(stakedBal)}
          </p>
          <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>STK Staked</p>
        </Card>

        {/* Pending rewards */}
        <Card style={{ cursor: "pointer" }} onClick={pending > 0n ? claim : undefined}>
          <Label>Pending Rewards</Label>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontSize: 36, color: "var(--accent2)", lineHeight: 1, marginBottom: 4 }}>
                {fmtShort(pending)}
              </p>
              <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>STK Claimable</p>
            </div>
            <button onClick={claim} disabled={txLoading || pending === 0n} style={{
              padding: "10px 20px", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent2)",
              background: "rgba(0,200,255,0.08)", color: "var(--accent2)", cursor: pending === 0n ? "not-allowed" : "pointer",
              fontSize: 13, fontWeight: 600, fontFamily: "var(--font-body)", opacity: pending === 0n ? 0.4 : 1,
            }}>
              Claim
            </button>
          </div>
        </Card>

        {/* APY + daily */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Card>
            <Label>Current APY</Label>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 32, color: "var(--warn)" }}>{apyPct}%</p>
          </Card>
          <Card>
            <Label>Est. Daily Yield</Label>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 32, color: "var(--text)" }}>{dailyReward}</p>
            <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>STK / day</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
