const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)));

  // 1. Deploy StakeToken (used as both staking + reward token for demo)
  console.log("\n[1/3] Deploying StakeToken...");
  const StakeToken = await ethers.getContractFactory("StakeToken");
  const stakeToken = await StakeToken.deploy();
  await stakeToken.waitForDeployment();
  const tokenAddr = await stakeToken.getAddress();
  console.log("  StakeToken deployed to:", tokenAddr);

  // 2. Deploy StakingPool
  console.log("\n[2/3] Deploying StakingPool...");
  const StakingPool = await ethers.getContractFactory("StakingPool");
  const stakingPool = await StakingPool.deploy(tokenAddr, tokenAddr);
  await stakingPool.waitForDeployment();
  const poolAddr = await stakingPool.getAddress();
  console.log("  StakingPool deployed to:", poolAddr);

  // 3. Fund the pool with 500,000 STK for rewards
  console.log("\n[3/3] Funding reward pool...");
  const fundAmount = ethers.parseEther("500000");
  await stakeToken.approve(poolAddr, fundAmount);
  await stakingPool.fundRewards(fundAmount);
  console.log("  Pool funded with 500,000 STK");

  // Save deployment info
  const deployment = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployer: deployer.address,
    stakeToken: tokenAddr,
    stakingPool: poolAddr,
    deployedAt: new Date().toISOString(),
  };

  const outDir = path.join(__dirname, "../frontend/src/utils");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "deployment.json"),
    JSON.stringify(deployment, null, 2)
  );

  console.log("\n✅ Deployment complete!");
  console.log(JSON.stringify(deployment, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
