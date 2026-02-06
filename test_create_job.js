// Quick test to create a job on Base Sepolia using the SDK
const { ClawClient } = require('./openclaw/dist');

const RPC_URL = "https://base-sepolia.g.alchemy.com/v2/3gy4xVeC1D_H4UBbkxKeQ";
const ESCROW_ADDRESS = "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad";
const PRIVATE_KEY = "2598041473feaba841b779bbd01d92539fa7b661ad14e3e7d7b2361e19bd61e0";
const WORKER_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

async function main() {
    console.log("🤖 Creating test job on Base Sepolia...");

    const client = new ClawClient({
        rpcUrl: RPC_URL,
        privateKey: PRIVATE_KEY,
        contractAddress: ESCROW_ADDRESS
    });

    try {
        const jobId = await client.hire(WORKER_ADDR, 10, "Test Job - Verify Dashboard Integration");
        console.log(`✅ Job #${jobId} Created on Base Sepolia!`);
        console.log(`\nNow refresh your dashboard at http://localhost:3002`);
        console.log(`The job should appear in "My Jobs" tab within a few seconds.`);
    } catch (e) {
        console.error("❌ Failed:", e.message);
    }
}

main();
