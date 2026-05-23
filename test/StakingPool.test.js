const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("StakingPool", function () {
  let stakeToken, stakingPool;
  let owner, alice, bob;
  const STAKE_AMOUNT = ethers.parseEther("1000");
  const FUND_AMOUNT = ethers.parseEther("100000");

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();

    const StakeToken = await ethers.getContractFactory("StakeToken");
    stakeToken = await StakeToken.deploy();

    const StakingPool = await ethers.getContractFactory("StakingPool");
    stakingPool = await StakingPool.deploy(
      await stakeToken.getAddress(),
      await stakeToken.getAddress()
    );

    // Fund pool
    await stakeToken.approve(await stakingPool.getAddress(), FUND_AMOUNT);
    await stakingPool.fundRewards(FUND_AMOUNT);

    // Give alice and bob tokens
    await stakeToken.transfer(alice.address, ethers.parseEther("10000"));
    await stakeToken.transfer(bob.address, ethers.parseEther("10000"));

    // Approve pool to spend their tokens
    await stakeToken.connect(alice).approve(await stakingPool.getAddress(), ethers.MaxUint256);
    await stakeToken.connect(bob).approve(await stakingPool.getAddress(), ethers.MaxUint256);
  });

  describe("Staking", function () {
    it("should allow staking tokens", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      const info = await stakingPool.stakes(alice.address);
      expect(info.amount).to.equal(STAKE_AMOUNT);
      expect(await stakingPool.totalStaked()).to.equal(STAKE_AMOUNT);
    });

    it("should revert on zero stake", async function () {
      await expect(stakingPool.connect(alice).stake(0)).to.be.revertedWith("Cannot stake 0");
    });

    it("should track multiple stakers", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await stakingPool.connect(bob).stake(STAKE_AMOUNT);
      expect(await stakingPool.totalStakers()).to.equal(2);
    });
  });

  describe("Rewards", function () {
    it("should accrue rewards over time", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await time.increase(86400); // 1 day
      const rewards = await stakingPool.pendingRewards(alice.address);
      expect(rewards).to.be.gt(0);
    });

    it("should allow claiming rewards", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await time.increase(86400 * 7); // 1 week
      const before = await stakeToken.balanceOf(alice.address);
      await stakingPool.connect(alice).claimRewards();
      const after = await stakeToken.balanceOf(alice.address);
      expect(after).to.be.gt(before);
    });

    it("should reset pending rewards after claim", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await time.increase(86400);
      await stakingPool.connect(alice).claimRewards();
      // Immediately after claim, pending should be ~0
      const pending = await stakingPool.pendingRewards(alice.address);
      expect(pending).to.be.lt(ethers.parseEther("0.001"));
    });
  });

  describe("Unstaking", function () {
    it("should allow partial unstake", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      const half = STAKE_AMOUNT / 2n;
      await stakingPool.connect(alice).unstake(half);
      const info = await stakingPool.stakes(alice.address);
      expect(info.amount).to.equal(half);
    });

    it("should revert if unstaking more than staked", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await expect(
        stakingPool.connect(alice).unstake(STAKE_AMOUNT * 2n)
      ).to.be.revertedWith("Insufficient staked balance");
    });

    it("should preserve pending rewards on unstake", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await time.increase(86400);
      const rewardsBefore = await stakingPool.pendingRewards(alice.address);
      await stakingPool.connect(alice).unstake(STAKE_AMOUNT / 2n);
      const info = await stakingPool.stakes(alice.address);
      expect(info.pendingRewards).to.be.gte(rewardsBefore);
    });
  });

  describe("Emergency Withdraw", function () {
    it("should return principal with no rewards", async function () {
      await stakingPool.connect(alice).stake(STAKE_AMOUNT);
      await time.increase(86400);
      const balBefore = await stakeToken.balanceOf(alice.address);
      await stakingPool.connect(alice).emergencyWithdraw();
      const balAfter = await stakeToken.balanceOf(alice.address);
      // Should only get back exactly STAKE_AMOUNT (no rewards)
      expect(balAfter - balBefore).to.equal(STAKE_AMOUNT);
    });
  });

  describe("Admin", function () {
    it("should allow owner to update reward rate", async function () {
      const newRate = 5_000_000_000n;
      await stakingPool.setRewardRate(newRate);
      expect(await stakingPool.rewardRatePerSecond()).to.equal(newRate);
    });

    it("should block non-owner from updating reward rate", async function () {
      await expect(
        stakingPool.connect(alice).setRewardRate(1000)
      ).to.be.reverted;
    });
  });

  describe("APY Calculation", function () {
    it("should return reasonable APY", async function () {
      const apy = await stakingPool.currentAPY();
      // Default rate should give ~1200 bps = 12%
      expect(apy).to.be.closeTo(1200n, 10n);
    });
  });
});
