import axios from "axios";

// Assume the backend is running locally on port 3000
const API_URL = "http://localhost:3000/api";

export async function open_job(worker: string, amount: string, description: string) {
    try {
        const res = await axios.post(`${API_URL}/jobs/open`, { worker, amount, description });
        return `🧾 New job created via ClawCommerce: jobId=${res.data.jobId}, amount=${amount} test-USDC, worker=${worker}. Funds escrowed on testnet. Tx: ${res.data.txHash}`;
    } catch (error: any) {
        return `Error opening job: ${error.response?.data?.error || error.message}`;
    }
}

export async function submit_result(jobId: string, resultUri: string) {
    try {
        const res = await axios.post(`${API_URL}/jobs/submit`, { jobId, resultUri });
        return `📤 Result submitted for job ${jobId}: ${resultUri}. Tx: ${res.data.tx}`;
    } catch (error: any) {
        return `Error submitting result: ${error.response?.data?.error || error.message}`;
    }
}

export async function release_payment(jobId: string) {
    try {
        const res = await axios.post(`${API_URL}/jobs/release`, { jobId });
        return `✅ Payment released for job ${jobId}. Tx: ${res.data.tx}`;
    } catch (error: any) {
        return `Error releasing payment: ${error.response?.data?.error || error.message}`;
    }
}

export async function show_jobs(agentAddress: string) {
    // Not implemented on backend yet, returning placeholder
    return "Job history feature coming soon.";
}

export async function show_reputation(agentAddress: string) {
    try {
        const res = await axios.get(`${API_URL}/reputation/${agentAddress}`);
        const { jobsCompleted, totalEarned, score } = res.data;
        return `🌟 Reputation for ${agentAddress}:\n- Jobs Completed: ${jobsCompleted}\n- Total Earned: ${totalEarned}\n- Credit Score: ${score}`;
    } catch (error: any) {
        return `Error fetching reputation: ${error.response?.data?.error || error.message}`;
    }
}
