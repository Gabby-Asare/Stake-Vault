import { ethers } from "ethers";

/** Format wei BigInt to readable string (e.g. 1234567.89) */
export function fmt(val, decimals = 2) {
  if (val === undefined || val === null) return "0";
  try {
    const ether = ethers.formatEther(BigInt(val));
    return parseFloat(ether).toLocaleString(undefined, { maximumFractionDigits: decimals });
  } catch {
    return "0";
  }
}

/** Short format with K/M suffix */
export function fmtShort(val) {
  if (val === undefined || val === null) return "0";
  try {
    const n = parseFloat(ethers.formatEther(BigInt(val)));
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
    return n.toFixed(4);
  } catch {
    return "0";
  }
}

/** Format an Ethereum address to short form */
export function shortAddr(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}
