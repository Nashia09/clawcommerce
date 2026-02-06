// Quick script to find deployment block
const { ethers } = require("ethers");

const RPC_URL = "https://base-sepolia.g.alchemy.com/v2/3gy4xVeC1D_H4UBbkxKeQ";
const CONTRACT_ADDRESS = "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad";

async function main() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Get contract code to verify it exists
    const code = await provider.getCode(CONTRACT_ADDRESS);
    if (code === '0x') {
        console.log("Contract not found at this address!");
        return;
    }

    console.log("Contract exists. Searching for deployment block...");

    // Binary search for deployment block
    let currentBlock = await provider.getBlockNumber();
    let low = 0;
    let high = currentBlock;
    let deploymentBlock = 0;

    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const codeAtBlock = await provider.getCode(CONTRACT_ADDRESS, mid);

        if (codeAtBlock !== '0x') {
            deploymentBlock = mid;
            high = mid - 1;
        } else {
            low = mid + 1;
        }
    }

    console.log(`\nDeployment Block: ${deploymentBlock}`);
    console.log(`Current Block: ${currentBlock}`);
    console.log(`\nUpdate eventsListener.ts line 24 to:`);
    console.log(`const events = await contract.queryFilter(filter, ${deploymentBlock}, "latest");`);
}

main().catch(console.error);
