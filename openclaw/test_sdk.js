const { ClawClient } = require('./dist');

// Config
const RPC_URL = "http://127.0.0.1:8545";
const ESCROW_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // Deployed address
const HIRER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // Account #0
const WORKER_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Account #1

async function main() {
    console.log("🤖 Agent starting...");

    const client = new ClawClient({
        rpcUrl: RPC_URL,
        privateKey: HIRER_KEY,
        contractAddress: ESCROW_ADDRESS
    });

    try {
        // 1. Hire
        console.log("\n1. Hiring Worker...");
        const jobId = await client.hire(WORKER_ADDR, 10, "Debugging 404 Error");
        console.log(`✅ Job #${jobId} Created!`);

        // 2. Verify Data
        const job = await client.getJob(jobId);
        console.log("Job Data:", {
            hirer: job.hirer,
            amount: job.amount.toString(),
            description: job.description
        });

    } catch (e) {
        console.error("❌ Simulation Failed:", e);
    }
}

main();
