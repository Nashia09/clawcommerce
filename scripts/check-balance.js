const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deployer address:", deployer.address);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("Balance:", ethers.formatEther(balance), "ETH");

    if (balance === 0n) {
        console.log("\n⚠️  WARNING: No ETH in wallet!");
        console.log("Get testnet ETH from: https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet");
    } else {
        console.log("\n✅ Wallet has funds, ready to deploy!");
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
