// Direct test of event querying
const { ethers } = require("ethers");
const fs = require("fs");

const RPC_URL = "https://base-sepolia.g.alchemy.com/v2/3gy4xVeC1D_H4UBbkxKeQ";
const CONTRACT_ADDRESS = "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad";

async function main() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    const artifactPath = "./artifacts/contracts/ClawCommerceEscrow.sol/ClawCommerceEscrow.json";
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
    const abi = artifact.abi;

    const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

    console.log("Querying JobCreated events from block 37307636...\n");

    const filter = contract.filters.JobCreated();
    const events = await contract.queryFilter(filter, 37307636, "latest");

    console.log(`Found ${events.length} events\n`);

    for (const event of events) {
        if ('args' in event) {
            const [jobId, hirer, worker, amount, description] = event.args;
            console.log(`Job #${jobId}:`);
            console.log(`  Hirer: ${hirer}`);
            console.log(`  Worker: ${worker}`);
            console.log(`  Amount: ${ethers.formatUnits(amount, 18)} USDC`);
            console.log(`  Description: ${description}`);
            console.log(`  Block: ${event.blockNumber}\n`);
        }
    }
}

main().catch(console.error);
