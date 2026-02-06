import * as dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

const addressesPath = path.join(__dirname, "../addresses.json");
const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));

export const config = {
    port: process.env.PORT || 3000,
    rpcUrl: process.env.BASE_SEPOLIA_RPC_URL || "http://127.0.0.1:8545", // Use Base Sepolia or fallback to local
    privateKey: process.env.PRIVATE_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", // Hardhat Account #0 (Hirer/Deployer default)
    contracts: {
        escrow: addresses.escrow,
        testUsdc: addresses.testUsdc,
    },
};
