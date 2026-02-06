try {
    console.log("Loading chai...");
    require("chai");
    console.log("Loading hardhat-network-helpers...");
    require("@nomicfoundation/hardhat-network-helpers");
    console.log("Loading hardhat-ethers...");
    require("@nomicfoundation/hardhat-ethers");
    console.log("All good.");
} catch (e) {
    console.error(e);
}
