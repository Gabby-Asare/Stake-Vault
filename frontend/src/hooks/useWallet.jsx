import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import deployment from "../utils/deployment.json";

const STAKING_ABI = [
  "function stake(uint256 amount) external",
  "function unstake(uint256 amount) external",
  "function claimRewards() external",
  "function emergencyWithdraw() external",
  "function pendingRewards(address user) external view returns (uint256)",
  "function stakes(address) external view returns (uint256 amount, uint256 stakedAt, uint256 pendingRewards, uint256 totalClaimed)",
  "function totalStaked() external view returns (uint256)",
  "function totalStakers() external view returns (uint256)",
  "function currentAPY() external view returns (uint256)",
  "function rewardRatePerSecond() external view returns (uint256)",
  "event Staked(address indexed user, uint256 amount)",
  "event Unstaked(address indexed user, uint256 amount)",
  "event RewardClaimed(address indexed user, uint256 amount)",
];

const TOKEN_ABI = [
  "function balanceOf(address) external view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function totalSupply() external view returns (uint256)",
];

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [address, setAddress] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  const [stakeInfo, setStakeInfo] = useState({ amount: 0n, stakedAt: 0n, pendingRewards: 0n, totalClaimed: 0n });
  const [tokenBalance, setTokenBalance] = useState(0n);
  const [allowance, setAllowance] = useState(0n);
  const [protocolStats, setProtocolStats] = useState({ totalStaked: 0n, totalStakers: 0, apy: 0 });
  const [txLoading, setTxLoading] = useState(false);
  const [txHash, setTxHash] = useState(null);

  const poolAddress = deployment.stakingPool;
  const tokenAddress = deployment.stakeToken;

  // Connect wallet
  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask not found. Please install it.");
      return;
    }
    setIsConnecting(true);
    setError(null);
    try {
      const _provider = new ethers.BrowserProvider(window.ethereum);
      await _provider.send("eth_requestAccounts", []);
      const _signer = await _provider.getSigner();
      const _address = await _signer.getAddress();
      const network = await _provider.getNetwork();

      setProvider(_provider);
      setSigner(_signer);
      setAddress(_address);
      setChainId(Number(network.chainId));
    } catch (e) {
      setError(e.message || "Connection failed");
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setProvider(null);
    setSigner(null);
    setAddress(null);
    setChainId(null);
    setStakeInfo({ amount: 0n, stakedAt: 0n, pendingRewards: 0n, totalClaimed: 0n });
    setTokenBalance(0n);
  }, []);

  // Fetch on-chain data
  const refresh = useCallback(async () => {
    if (!provider || !address) return;
    try {
      const pool = new ethers.Contract(poolAddress, STAKING_ABI, provider);
      const token = new ethers.Contract(tokenAddress, TOKEN_ABI, provider);

      const [info, pending, balance, allowed, totalStaked, totalStakers, apy] = await Promise.all([
        pool.stakes(address),
        pool.pendingRewards(address),
        token.balanceOf(address),
        token.allowance(address, poolAddress),
        pool.totalStaked(),
        pool.totalStakers(),
        pool.currentAPY(),
      ]);

      setStakeInfo({ ...info, pendingRewards: pending });
      setTokenBalance(balance);
      setAllowance(allowed);
      setProtocolStats({ totalStaked, totalStakers: Number(totalStakers), apy: Number(apy) });
    } catch (e) {
      console.error("Refresh error:", e);
    }
  }, [provider, address, poolAddress, tokenAddress]);

  useEffect(() => {
    if (address) {
      refresh();
      const id = setInterval(refresh, 15000); // every 15s
      return () => clearInterval(id);
    }
  }, [address, refresh]);

  // Wallet event listeners
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccounts = (accounts) => {
      if (accounts.length === 0) disconnect();
      else setAddress(accounts[0]);
    };
    const handleChain = (id) => setChainId(parseInt(id, 16));
    window.ethereum.on("accountsChanged", handleAccounts);
    window.ethereum.on("chainChanged", handleChain);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccounts);
      window.ethereum.removeListener("chainChanged", handleChain);
    };
  }, [disconnect]);

  // Tx helper
  const sendTx = useCallback(async (fn) => {
    setTxLoading(true);
    setTxHash(null);
    setError(null);
    try {
      const tx = await fn();
      setTxHash(tx.hash);
      await tx.wait();
      await refresh();
    } catch (e) {
      setError(e.reason || e.message || "Transaction failed");
    } finally {
      setTxLoading(false);
    }
  }, [refresh]);

  const approve = useCallback((amount) => {
    const token = new ethers.Contract(tokenAddress, TOKEN_ABI, signer);
    return sendTx(() => token.approve(poolAddress, amount));
  }, [signer, tokenAddress, poolAddress, sendTx]);

  const stake = useCallback((amount) => {
    const pool = new ethers.Contract(poolAddress, STAKING_ABI, signer);
    return sendTx(() => pool.stake(amount));
  }, [signer, poolAddress, sendTx]);

  const unstake = useCallback((amount) => {
    const pool = new ethers.Contract(poolAddress, STAKING_ABI, signer);
    return sendTx(() => pool.unstake(amount));
  }, [signer, poolAddress, sendTx]);

  const claim = useCallback(() => {
    const pool = new ethers.Contract(poolAddress, STAKING_ABI, signer);
    return sendTx(() => pool.claimRewards());
  }, [signer, poolAddress, sendTx]);

  const emergencyWithdraw = useCallback(() => {
    const pool = new ethers.Contract(poolAddress, STAKING_ABI, signer);
    return sendTx(() => pool.emergencyWithdraw());
  }, [signer, poolAddress, sendTx]);

  return (
    <WalletContext.Provider value={{
      address, chainId, isConnecting, error, txLoading, txHash,
      stakeInfo, tokenBalance, allowance, protocolStats,
      connect, disconnect, approve, stake, unstake, claim, emergencyWithdraw, refresh,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
