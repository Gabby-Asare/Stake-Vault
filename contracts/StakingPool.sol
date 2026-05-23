// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

// ─────────────────────────────────────────────
//  STAKE Token — mintable ERC-20 for demo
// ─────────────────────────────────────────────
contract StakeToken is ERC20, Ownable {
    constructor() ERC20("StakeToken", "STK") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** 18); // 1M initial supply
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}

// ─────────────────────────────────────────────
//  Staking Pool
//  • Users stake STK tokens
//  • Rewards accrue per second at a fixed APY
//  • Owner can update APY rate
//  • Emergency withdraw (no rewards) available
// ─────────────────────────────────────────────
contract StakingPool is Ownable, ReentrancyGuard {

    // ── State ──────────────────────────────────
    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;

    uint256 public rewardRatePerSecond; // reward tokens per staked token per second (scaled 1e18)
    uint256 public totalStaked;
    uint256 public totalRewardsPaid;

    struct StakeInfo {
        uint256 amount;          // tokens currently staked
        uint256 stakedAt;        // timestamp of last stake/update
        uint256 pendingRewards;  // accumulated rewards not yet claimed
        uint256 totalClaimed;    // lifetime claimed rewards
    }

    mapping(address => StakeInfo) public stakes;
    address[] private _stakers;
    mapping(address => bool) private _isStaker;

    // ── Events ─────────────────────────────────
    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event RewardClaimed(address indexed user, uint256 amount);
    event EmergencyWithdraw(address indexed user, uint256 amount);
    event RewardRateUpdated(uint256 oldRate, uint256 newRate);

    // ── Constructor ────────────────────────────
    // Default APY ≈ 12% → rate = 0.12 / (365 * 86400) * 1e18
    constructor(address _stakingToken, address _rewardToken) Ownable(msg.sender) {
        stakingToken = IERC20(_stakingToken);
        rewardToken = IERC20(_rewardToken);
        rewardRatePerSecond = 3_805_175_038; // ~12% APY scaled
    }

    // ── User Functions ─────────────────────────

    /// @notice Stake `amount` STK tokens
    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "Cannot stake 0");

        StakeInfo storage info = stakes[msg.sender];

        // Accumulate any pending rewards before changing balance
        if (info.amount > 0) {
            info.pendingRewards += _calculateRewards(msg.sender);
        }

        stakingToken.transferFrom(msg.sender, address(this), amount);
        info.amount += amount;
        info.stakedAt = block.timestamp;
        totalStaked += amount;

        if (!_isStaker[msg.sender]) {
            _stakers.push(msg.sender);
            _isStaker[msg.sender] = true;
        }

        emit Staked(msg.sender, amount);
    }

    /// @notice Unstake `amount` tokens (rewards remain claimable)
    function unstake(uint256 amount) external nonReentrant {
        StakeInfo storage info = stakes[msg.sender];
        require(info.amount >= amount, "Insufficient staked balance");

        // Accumulate rewards up to now
        info.pendingRewards += _calculateRewards(msg.sender);
        info.stakedAt = block.timestamp;

        info.amount -= amount;
        totalStaked -= amount;

        stakingToken.transfer(msg.sender, amount);
        emit Unstaked(msg.sender, amount);
    }

    /// @notice Claim all pending + accrued rewards
    function claimRewards() external nonReentrant {
        StakeInfo storage info = stakes[msg.sender];
        uint256 reward = info.pendingRewards + _calculateRewards(msg.sender);
        require(reward > 0, "No rewards to claim");

        info.pendingRewards = 0;
        info.stakedAt = block.timestamp;
        info.totalClaimed += reward;
        totalRewardsPaid += reward;

        rewardToken.transfer(msg.sender, reward);
        emit RewardClaimed(msg.sender, reward);
    }

    /// @notice Emergency withdraw — no rewards, just principal
    function emergencyWithdraw() external nonReentrant {
        StakeInfo storage info = stakes[msg.sender];
        uint256 amount = info.amount;
        require(amount > 0, "Nothing staked");

        info.amount = 0;
        info.pendingRewards = 0;
        info.stakedAt = 0;
        totalStaked -= amount;

        stakingToken.transfer(msg.sender, amount);
        emit EmergencyWithdraw(msg.sender, amount);
    }

    // ── View Functions ─────────────────────────

    /// @notice Returns live pending rewards for a user
    function pendingRewards(address user) external view returns (uint256) {
        StakeInfo memory info = stakes[user];
        return info.pendingRewards + _calculateRewards(user);
    }

    /// @notice APY in basis points (e.g. 1200 = 12%)
    function currentAPY() external view returns (uint256) {
        return (rewardRatePerSecond * 365 * 86400 * 10000) / 1e18;
    }

    /// @notice Total number of unique stakers
    function totalStakers() external view returns (uint256) {
        return _stakers.length;
    }

    /// @notice Paginated list of staker addresses
    function getStakers(uint256 offset, uint256 limit)
        external view returns (address[] memory)
    {
        uint256 end = offset + limit > _stakers.length ? _stakers.length : offset + limit;
        address[] memory result = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = _stakers[i];
        }
        return result;
    }

    // ── Owner Functions ────────────────────────

    /// @notice Update reward rate (newRate in tokens-per-token-per-second × 1e18)
    function setRewardRate(uint256 newRate) external onlyOwner {
        emit RewardRateUpdated(rewardRatePerSecond, newRate);
        rewardRatePerSecond = newRate;
    }

    /// @notice Fund the pool with reward tokens
    function fundRewards(uint256 amount) external onlyOwner {
        rewardToken.transferFrom(msg.sender, address(this), amount);
    }

    /// @notice Recover any accidentally sent ERC20 (not staking or reward token)
    function recoverERC20(address token, uint256 amount) external onlyOwner {
        require(token != address(stakingToken), "Cannot recover staking token");
        require(token != address(rewardToken), "Cannot recover reward token");
        IERC20(token).transfer(owner(), amount);
    }

    // ── Internal ───────────────────────────────

    function _calculateRewards(address user) internal view returns (uint256) {
        StakeInfo memory info = stakes[user];
        if (info.amount == 0 || info.stakedAt == 0) return 0;
        uint256 elapsed = block.timestamp - info.stakedAt;
        return (info.amount * rewardRatePerSecond * elapsed) / 1e18;
    }
}
