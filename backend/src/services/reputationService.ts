interface Reputation {
    jobsCompleted: number;
    totalEarned: number; // in simple units for display
    score: number;
}

const db: Record<string, Reputation> = {};

export class ReputationService {
    getReputation(agentAddress: string): Reputation {
        return db[agentAddress] || { jobsCompleted: 0, totalEarned: 0, score: 0 };
    }

    updateReputation(agentAddress: string, amountEarned: number) {
        if (!db[agentAddress]) {
            db[agentAddress] = { jobsCompleted: 0, totalEarned: 0, score: 0 };
        }
        const rep = db[agentAddress];
        rep.jobsCompleted += 1;
        rep.totalEarned += amountEarned;
        // Simple score: 10 points per job + 1 point per unit earned
        rep.score = (rep.jobsCompleted * 10) + Math.floor(rep.totalEarned);
    }
}

export const reputationService = new ReputationService();
