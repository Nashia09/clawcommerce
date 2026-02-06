const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    // Deploy TestUSDC first
    const TestUSDC = await ethers.getContractFactory("TestUSDC");
    const token = await TestUSDC.deploy();
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();
    console.log(`TestUSDC deployed to ${tokenAddress}`);

    // Deploy Escrow
    const Escrow = await ethers.getContractFactory("ClawCommerceEscrow");
    const escrow = await Escrow.deploy(tokenAddress);
    await escrow.waitForDeployment();
    console.log(`ClawCommerceEscrow deployed to ${await escrow.getAddress()}`);

    const addresses = {
        testUsdc: tokenAddress,
        escrow: await escrow.getAddress()
    };

    const fs = require("fs");
    fs.writeFileSync("backend/addresses.json", JSON.stringify(addresses, null, 2));
    console.log("Addresses saved to backend/addresses.json");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
