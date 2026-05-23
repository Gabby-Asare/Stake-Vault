# StakeVault — Token Staking Dashboard

> A full-stack Web3 DeFi project built with **Solidity**, **Python (FastAPI)**, and **React**.  
> Stake ERC-20 tokens, earn yield, track rewards in real-time, and explore analytics.

![Stack](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat&logo=solidity)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)
![Hardhat](https://img.shields.io/badge/Hardhat-2.22-yellow?style=flat)
![Network](https://img.shields.io/badge/Network-Polygon_Mumbai-8247E5?style=flat)

---

## Architecture

```
stakevault/
├── contracts/
│   └── StakingPool.sol      # StakeToken (ERC-20) + StakingPool contracts
├── scripts/
│   └── deploy.js            # Hardhat deploy script (auto-saves addresses to frontend)
├── test/
│   └── StakingPool.test.js  # Full Hardhat test suite (15+ tests)
├── backend/
│   ├── main.py              # FastAPI server — APY engine, analytics, projections
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── hooks/useWallet.jsx        # MetaMask + ethers.js context
│       ├── components/
│       │   ├── Header.jsx             # Sticky nav with wallet connect
│       │   ├── ProtocolBanner.jsx     # Live scrolling stats ticker
│       │   ├── StakePanel.jsx         # Stake / Unstake / Claim UI
│       │   ├── PortfolioCard.jsx      # Position overview + Python projections
│       │   ├── RewardsChart.jsx       # Recharts area chart from Python API
│       │   ├── Leaderboard.jsx        # Top stakers leaderboard
│       │   └── ConnectOverlay.jsx     # Landing connect screen
│       ├── utils/format.js            # Wei formatting helpers
│       └── styles/global.css          # Dark industrial theme
└── hardhat.config.js
```

---

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Start a local Hardhat node

```bash
npm run node
# Hardhat prints 20 test accounts with private keys — copy one
```

### 3. Deploy contracts

In a new terminal:
```bash
npm run deploy:local
# Contracts deployed → addresses auto-saved to frontend/src/utils/deployment.json
```

### 4. Start the Python backend

```bash
# Copy .env.example → .env and fill in the contract addresses from deployment.json
cp .env.example .env

cd backend
pip install -r requirements.txt
npm run backend     # or: uvicorn main:app --reload --port 8000
```

### 5. Start the React frontend

```bash
npm run frontend    # http://localhost:3000
```

### 6. Connect MetaMask

- Add network: **Localhost 8545**, Chain ID **31337**
- Import a test account using one of the private keys Hardhat printed
- Connect wallet in the app → stake tokens → watch rewards accrue!

---

## Smart Contracts

### `StakeToken` (ERC-20)
- 1,000,000 STK initial supply minted to deployer
- `mint(address, amount)` — owner only

### `StakingPool`
| Function | Description |
|---|---|
| `stake(amount)` | Deposit STK tokens |
| `unstake(amount)` | Withdraw principal (rewards preserved) |
| `claimRewards()` | Claim all pending rewards |
| `emergencyWithdraw()` | Withdraw principal immediately, forfeit rewards |
| `pendingRewards(user)` | View live accruing rewards |
| `currentAPY()` | Returns APY in basis points |
| `setRewardRate(rate)` | Owner: update reward rate |
| `fundRewards(amount)` | Owner: deposit reward tokens |

Default APY: **12%** (~3,805,175,038 tokens-per-token-per-second × 10¹⁸)

---

## Python API Endpoints

Start with: `uvicorn main:app --reload --port 8000`  
Docs at: `http://localhost:8000/docs`

| Endpoint | Description |
|---|---|
| `GET /health` | Pool health + estimated runway |
| `GET /protocol` | TVL, APY, total stakers, reward balance |
| `GET /user/{address}` | Per-user stats + reward projections |
| `GET /projections/{address}` | Simple vs compound reward curves |
| `GET /leaderboard` | Top stakers ranked by amount |
| `GET /apy/scenarios` | Multi-APY comparison table |

---

## Deploy to Polygon Mumbai (Testnet)

```bash
# 1. Get test MATIC from https://faucet.polygon.technology/
# 2. Add your private key to .env
# 3. Deploy
npm run deploy:mumbai

# 4. Verify contract (optional)
npx hardhat verify --network mumbai <STAKING_POOL_ADDRESS> <TOKEN_ADDRESS> <TOKEN_ADDRESS>
```

---

## Run Tests

```bash
npm test
# 15 tests covering: staking, rewards, unstaking, emergency withdraw, admin, APY
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity 0.8.20, OpenZeppelin 5, Hardhat |
| Blockchain | Polygon Mumbai (EVM-compatible) |
| Backend | Python 3.11, FastAPI, web3.py |
| Frontend | React 18, Vite, ethers.js v6 |
| Charts | Recharts |
| Fonts | Bebas Neue, DM Mono, Manrope |

---

## Portfolio Notes

This project demonstrates:
- **Smart contract design**: Reentrancy guards, access control, event emission, pausable patterns
- **DeFi mechanics**: Reward accrual per second, compound vs simple interest, APY calculation
- **Python × Web3**: Reading on-chain state with web3.py, building analytics APIs
- **Modern React**: Context API, custom hooks, real-time polling, BigInt handling
- **Full-stack integration**: Frontend reads both the chain (ethers.js) and off-chain API (FastAPI) simultaneously
