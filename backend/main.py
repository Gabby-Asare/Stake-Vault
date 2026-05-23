"""
Token Staking Dashboard — Python Backend
FastAPI server that reads on-chain data and provides:
  • APY calculations with compound interest
  • Protocol-wide analytics
  • Historical reward projections
  • Health metrics for the staking pool

Run:  uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware
import json, os, math
from datetime import datetime, timedelta
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

# ─────────────────────────────────────────────
#  App setup
# ─────────────────────────────────────────────
app = FastAPI(
    title="Staking Dashboard API",
    description="On-chain analytics & APY engine for the Token Staking DApp",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────
#  Web3 connection
# ─────────────────────────────────────────────
RPC_URL = os.getenv("RPC_URL", "http://127.0.0.1:8545")
STAKING_POOL_ADDRESS = os.getenv("STAKING_POOL_ADDRESS", "")
STAKE_TOKEN_ADDRESS = os.getenv("STAKE_TOKEN_ADDRESS", "")

w3 = Web3(Web3.HTTPProvider(RPC_URL))
w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)

# Minimal ABI — only what we read
POOL_ABI = json.loads("""[
  {"inputs":[],"name":"totalStaked","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"totalRewardsPaid","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"rewardRatePerSecond","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"totalStakers","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"currentAPY","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"name":"user","type":"address"}],"name":"pendingRewards","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"name":"user","type":"address"}],"name":"stakes","outputs":[{"name":"amount","type":"uint256"},{"name":"stakedAt","type":"uint256"},{"name":"pendingRewards","type":"uint256"},{"name":"totalClaimed","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"name":"offset","type":"uint256"},{"name":"limit","type":"uint256"}],"name":"getStakers","outputs":[{"type":"address[]"}],"stateMutability":"view","type":"function"}
]""")

TOKEN_ABI = json.loads("""[
  {"inputs":[],"name":"totalSupply","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"name":"account","type":"address"}],"name":"balanceOf","outputs":[{"type":"uint256"}],"stateMutability":"view","type":"function"}
]""")


def get_pool():
    if not STAKING_POOL_ADDRESS:
        raise HTTPException(503, "STAKING_POOL_ADDRESS not configured")
    return w3.eth.contract(
        address=Web3.to_checksum_address(STAKING_POOL_ADDRESS),
        abi=POOL_ABI
    )

def get_token():
    if not STAKE_TOKEN_ADDRESS:
        raise HTTPException(503, "STAKE_TOKEN_ADDRESS not configured")
    return w3.eth.contract(
        address=Web3.to_checksum_address(STAKE_TOKEN_ADDRESS),
        abi=TOKEN_ABI
    )

def from_wei(val: int) -> float:
    return val / 1e18


# ─────────────────────────────────────────────
#  Models
# ─────────────────────────────────────────────
class ProtocolStats(BaseModel):
    total_staked: float
    total_rewards_paid: float
    total_stakers: int
    apy_bps: int
    apy_percent: float
    reward_rate_per_second: float
    token_total_supply: float
    pool_reward_balance: float
    tvl_usd: Optional[float] = None

class UserStats(BaseModel):
    address: str
    staked_amount: float
    pending_rewards: float
    total_claimed: float
    staked_since: Optional[datetime]
    daily_reward: float
    weekly_reward: float
    monthly_reward: float
    annual_reward: float

class ProjectionPoint(BaseModel):
    days: int
    date: str
    simple_rewards: float
    compound_rewards: float
    total_value_simple: float
    total_value_compound: float

class HealthReport(BaseModel):
    connected: bool
    chain_id: int
    block_number: int
    pool_funded: bool
    estimated_runway_days: float
    reward_to_stake_ratio: float


# ─────────────────────────────────────────────
#  Routes
# ─────────────────────────────────────────────

@app.get("/health", response_model=HealthReport, tags=["System"])
async def health():
    """Pool health & runway estimation."""
    try:
        chain_id = w3.eth.chain_id
        block = w3.eth.block_number
        pool = get_pool()
        token = get_token()

        total_staked = from_wei(pool.functions.totalStaked().call())
        rate = pool.functions.rewardRatePerSecond().call()
        pool_addr = Web3.to_checksum_address(STAKING_POOL_ADDRESS)
        reward_balance = from_wei(token.functions.balanceOf(pool_addr).call())

        # Daily rewards drain = totalStaked * rate * 86400 / 1e18
        daily_drain = total_staked * (rate / 1e18) * 86400
        runway = (reward_balance / daily_drain) if daily_drain > 0 else float("inf")

        return HealthReport(
            connected=True,
            chain_id=chain_id,
            block_number=block,
            pool_funded=reward_balance > 0,
            estimated_runway_days=round(min(runway, 9999), 1),
            reward_to_stake_ratio=round(reward_balance / total_staked, 4) if total_staked > 0 else 0,
        )
    except Exception as e:
        return HealthReport(
            connected=False, chain_id=0, block_number=0,
            pool_funded=False, estimated_runway_days=0, reward_to_stake_ratio=0
        )


@app.get("/protocol", response_model=ProtocolStats, tags=["Protocol"])
async def protocol_stats():
    """Aggregate protocol-level statistics."""
    pool = get_pool()
    token = get_token()

    total_staked_raw = pool.functions.totalStaked().call()
    rewards_paid_raw = pool.functions.totalRewardsPaid().call()
    rate_raw = pool.functions.rewardRatePerSecond().call()
    total_stakers = pool.functions.totalStakers().call()
    apy_bps = pool.functions.currentAPY().call()
    total_supply_raw = token.functions.totalSupply().call()
    pool_addr = Web3.to_checksum_address(STAKING_POOL_ADDRESS)
    pool_balance_raw = token.functions.balanceOf(pool_addr).call()

    return ProtocolStats(
        total_staked=from_wei(total_staked_raw),
        total_rewards_paid=from_wei(rewards_paid_raw),
        total_stakers=total_stakers,
        apy_bps=apy_bps,
        apy_percent=apy_bps / 100,
        reward_rate_per_second=rate_raw / 1e18,
        token_total_supply=from_wei(total_supply_raw),
        pool_reward_balance=from_wei(pool_balance_raw),
    )


@app.get("/user/{address}", response_model=UserStats, tags=["User"])
async def user_stats(address: str):
    """Per-user staking stats and reward projections."""
    try:
        addr = Web3.to_checksum_address(address)
    except Exception:
        raise HTTPException(400, "Invalid Ethereum address")

    pool = get_pool()
    info = pool.functions.stakes(addr).call()
    pending_raw = pool.functions.pendingRewards(addr).call()
    rate_raw = pool.functions.rewardRatePerSecond().call()

    staked = from_wei(info[0])
    rate = rate_raw / 1e18
    daily = staked * rate * 86400
    staked_ts = info[1]

    return UserStats(
        address=addr,
        staked_amount=staked,
        pending_rewards=from_wei(pending_raw),
        total_claimed=from_wei(info[3]),
        staked_since=datetime.fromtimestamp(staked_ts) if staked_ts > 0 else None,
        daily_reward=round(daily, 6),
        weekly_reward=round(daily * 7, 6),
        monthly_reward=round(daily * 30, 6),
        annual_reward=round(daily * 365, 6),
    )


@app.get("/projections/{address}", response_model=list[ProjectionPoint], tags=["Analytics"])
async def reward_projections(
    address: str,
    days: int = Query(365, ge=1, le=1825, description="Projection horizon in days"),
    compound_interval_days: int = Query(30, ge=1, le=365, description="Compounding frequency in days"),
):
    """
    Project future rewards with simple vs compound strategies.
    Compound assumes user re-stakes rewards every `compound_interval_days`.
    """
    try:
        addr = Web3.to_checksum_address(address)
    except Exception:
        raise HTTPException(400, "Invalid Ethereum address")

    pool = get_pool()
    info = pool.functions.stakes(addr).call()
    rate_raw = pool.functions.rewardRatePerSecond().call()

    principal = from_wei(info[0])
    if principal == 0:
        return []

    rate_per_day = (rate_raw / 1e18) * 86400
    checkpoints = [1, 7, 14, 30, 60, 90, 180, 270, 365, 545, 730, 912, 1095, 1460, 1825]
    checkpoints = sorted(set(d for d in checkpoints if d <= days) | {days})

    points = []
    today = datetime.utcnow()

    compound_rate = rate_raw / 1e18 * 86400 * compound_interval_days
    n_compounds = days / compound_interval_days

    for d in checkpoints:
        simple = principal * rate_per_day * d
        # A = P * (1 + r)^n  where r = rate per compound period
        compounds_so_far = d / compound_interval_days
        compound = principal * ((1 + compound_rate) ** compounds_so_far - 1)

        points.append(ProjectionPoint(
            days=d,
            date=(today + timedelta(days=d)).strftime("%Y-%m-%d"),
            simple_rewards=round(simple, 4),
            compound_rewards=round(compound, 4),
            total_value_simple=round(principal + simple, 4),
            total_value_compound=round(principal + compound, 4),
        ))

    return points


@app.get("/leaderboard", tags=["Analytics"])
async def leaderboard(limit: int = Query(10, ge=1, le=50)):
    """Top stakers by staked amount."""
    pool = get_pool()
    total = pool.functions.totalStakers().call()
    if total == 0:
        return []

    stakers = pool.functions.getStakers(0, min(total, 200)).call()
    results = []
    for addr in stakers:
        info = pool.functions.stakes(addr).call()
        if info[0] > 0:
            results.append({
                "address": addr,
                "staked": round(from_wei(info[0]), 4),
                "total_claimed": round(from_wei(info[3]), 4),
            })

    results.sort(key=lambda x: x["staked"], reverse=True)
    return results[:limit]


@app.get("/apy/scenarios", tags=["Analytics"])
async def apy_scenarios(principal: float = Query(1000.0, gt=0)):
    """
    Compare reward outcomes across multiple APY scenarios
    for a given principal amount (useful for UI tooltips).
    """
    scenarios = []
    for apy_pct in [5, 8, 12, 15, 20, 25]:
        rate_per_day = (apy_pct / 100) / 365
        scenarios.append({
            "apy_percent": apy_pct,
            "daily": round(principal * rate_per_day, 4),
            "weekly": round(principal * rate_per_day * 7, 4),
            "monthly": round(principal * rate_per_day * 30, 4),
            "annual": round(principal * apy_pct / 100, 4),
        })
    return {"principal": principal, "scenarios": scenarios}
