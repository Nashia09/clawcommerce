// Test WebSocket connection and create a new job
const { ClawClient } = require('./openclaw/dist');

const RPC_URL = "wss://base-sepolia.g.alchemy.com/v2/3gy4xVeC1D_H4UBbkxKeQ";
const ESCROW_ADDRESS = "0xd7F730d390a33db457afcC5e6b1003e94EFDb3Ad";
const PRIVATE_KEY = "2598041473feaba841b779bbd01d92539fa7b661ad14e3e7d7b2361e19bd61e0";
const WORKER_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

async function main() {
    console.log("🧪 Testing WebSocket + Creating New Job\n");

    const client = new ClawClient({
        rpcUrl: RPC_URL.replace('wss://', 'https://'), // SDK uses HTTP for transactions
        privateKey: PRIVATE_KEY,
        contractAddress: ESCROW_ADDRESS
    });

    try {
        const jobId = await client.hire(WORKER_ADDR, 15, "WebSocket Test Job - Should appear in dashboard!");
        console.log(`\n✅ Job #${jobId} Created!`);
        console.log(`\n📡 The backend should catch this event via WebSocket within seconds.`);
        console.log(`\nWait 5 seconds, then check:`);
        console.log(`  curl http://localhost:3000/api/jobs/0xe3619BA18807E5dD54E1C49D758E1DD5d2fDE611`);
        console.log(`\nOr refresh your dashboard at http://localhost:3002`);
    } catch (e) {
        console.error("❌ Failed:", e.message);
    }
}

main();
