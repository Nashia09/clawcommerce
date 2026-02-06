import { ethers } from "ethers";
import { config } from "../config";
import { reputationService } from "../services/reputationService";
import { jobRepository, JobStatus } from "../db/jobRepository";
import fs from "fs";
import path from "path";

// Load ABI
const artifactPath = path.join(__dirname, "../../../artifacts/contracts/ClawCommerceEscrow.sol/ClawCommerceEscrow.json");
const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
const abi = artifact.abi;

const provider = new ethers.WebSocketProvider(config.rpcUrl);
const contract = new ethers.Contract(config.contracts.escrow, abi, provider);

console.log("Starting event listener with WebSocket...");

// Scan for historical events (now with WebSocket, no chunking needed)
async function scanHistoricalEvents() {
    console.log("Scanning for historical events...");
    try {
        const filter = contract.filters.JobCreated();
        const deploymentBlock = 37307636;
        const events = await contract.queryFilter(filter, deploymentBlock, "latest");

        console.log(`Found ${events.length} historical JobCreated events`);

        for (const event of events) {
            if ('args' in event) {
                const [jobId, hirer, worker, amount, description] = event.args;
                try {
                    jobRepository.createJob({
                        jobId: Number(jobId),
                        hirer,
                        worker,
                        amount: ethers.formatUnits(amount, 18),
                        description,
                    });
                    console.log(`✅ Indexed historical Job #${jobId}`);
                } catch (error: any) {
                    if (error.message?.includes('UNIQUE constraint')) {
                        // Job already exists, skip
                    } else {
                        console.error(`Error indexing historical job #${jobId}:`, error);
                    }
                }
            }
        }
        console.log("Historical scan complete!");
    } catch (error) {
        console.error("Error scanning historical events:", error);
    }
}

// Run historical scan on startup
scanHistoricalEvents();

// Listen for JobCreated events (WebSocket real-time)
contract.on("JobCreated", (jobId, hirer, worker, amount, description) => {
    console.log(`Event: JobCreated - Job #${jobId}`);
    try {
        jobRepository.createJob({
            jobId: Number(jobId),
            hirer,
            worker,
            amount: ethers.formatUnits(amount, 18),
            description,
        });
        console.log(`✅ Job #${jobId} indexed in database`);
    } catch (error: any) {
        if (!error.message?.includes('UNIQUE constraint')) {
            console.error(`Error indexing JobCreated:`, error);
        }
    }
});

// Listen for ResultSubmitted events
contract.on("ResultSubmitted", (jobId, worker, resultUri) => {
    console.log(`Event: ResultSubmitted - Job #${jobId}`);
    try {
        jobRepository.updateJobStatus(Number(jobId), JobStatus.SUBMITTED, resultUri);
        console.log(`✅ Job #${jobId} status updated to SUBMITTED`);
    } catch (error) {
        console.error(`Error updating ResultSubmitted:`, error);
    }
});

// Listen for PaymentReleased events
contract.on("PaymentReleased", (jobId, hirer, worker, amount) => {
    console.log(`Event: PaymentReleased - Job #${jobId}, Worker: ${worker}, Amount: ${amount}`);
    try {
        jobRepository.updateJobStatus(Number(jobId), JobStatus.RELEASED);
        const earned = parseFloat(ethers.formatUnits(amount, 18));
        reputationService.updateReputation(worker, earned);
        console.log(`✅ Job #${jobId} status updated to RELEASED`);
        console.log(`✅ Reputation updated for ${worker}`);
    } catch (error) {
        console.error(`Error processing PaymentReleased:`, error);
    }
});

console.log("WebSocket event listeners active!");
