const hre = require("hardhat");
const fs = require("fs");

async function main() {
    const addresses = JSON.parse(fs.readFileSync("backend/addresses.json", "utf8"));
    const usdcAddress = addresses.testUsdc;

    console.log("Minting TestUSDC on Base Sepolia...");
    console.log("Token Address:", usdcAddress);

    const [deployer] = await hre.ethers.getSigners();
    console.log("Minting to:", deployer.address);

    const TestUSDC = await hre.ethers.getContractFactory("TestUSDC");
    const usdc = TestUSDC.attach(usdcAddress);

    const amount = hre.ethers.parseUnits("1000", 18); // 1000 USDC
    const tx = await usdc.mint(deployer.address, amount);
    await tx.wait();

    console.log("✅ Minted 1000 TestUSDC!");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
