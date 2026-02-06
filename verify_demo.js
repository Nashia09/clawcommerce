const axios = require('axios');

const API_URL = 'http://localhost:3000/api';
const WORKER = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d'; // Hardhat Account #1 private key... wait, I need ADDRESS for open_job, not PRIVATE KEY.
// Hardhat Account #1 Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
const WORKER_ADDRESS = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';

async function runDemo() {
    try {
        console.log("1. Opening Job...");
        const openRes = await axios.post(`${API_URL}/jobs/open`, {
            worker: WORKER_ADDRESS,
            amount: "100", // 100 Tokens
            description: "Design a logo"
        });
        console.log("Job Created:", openRes.data);
        const jobId = openRes.data.jobId;

        console.log(`2. Submitting Result for Job ${jobId}...`);
        const submitRes = await axios.post(`${API_URL}/jobs/submit`, {
            jobId: jobId,
            resultUri: "http://example.com/logo.png"
        });
        console.log("Result Submitted:", submitRes.data);

        console.log(`3. Releasing Payment for Job ${jobId}...`);
        const releaseRes = await axios.post(`${API_URL}/jobs/release`, {
            jobId: jobId
        });
        console.log("Payment Released:", releaseRes.data);

        // Wait a bit for event listener to process
        console.log("Waiting for reputation update...");
        await new Promise(r => setTimeout(r, 2000));

        console.log("4. Checking Reputation...");
        const repRes = await axios.get(`${API_URL}/reputation/${WORKER_ADDRESS}`);
        console.log("Reputation:", repRes.data);

        if (repRes.data.jobsCompleted >= 1 && repRes.data.totalEarned >= 100) {
            console.log("SUCCESS: Full flow verified!");
        } else {
            console.error("FAILURE: Reputation verification failed.");
        }

    } catch (e) {
        console.error("Error running demo:", e.response ? e.response.data : e.message);
    }
}

runDemo();
