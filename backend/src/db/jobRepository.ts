import { db } from "./database";

export enum JobStatus {
    OPEN = "OPEN",
    SUBMITTED = "SUBMITTED",
    RELEASED = "RELEASED",
    CANCELLED = "CANCELLED",
}

export interface Job {
    jobId: number;
    hirer: string;
    worker: string;
    amount: string;
    description: string;
    status: JobStatus;
    resultUri?: string;
    createdAt: number;
    updatedAt: number;
}

export interface CreateJobData {
    jobId: number;
    hirer: string;
    worker: string;
    amount: string;
    description: string;
}

export class JobRepository {
    createJob(data: CreateJobData): Job {
        const now = Date.now();
        const stmt = db.prepare(`
      INSERT INTO jobs (jobId, hirer, worker, amount, description, status, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        stmt.run(
            data.jobId,
            data.hirer,
            data.worker,
            data.amount,
            data.description,
            JobStatus.OPEN,
            now,
            now
        );

        return this.getJobById(data.jobId)!;
    }

    updateJobStatus(jobId: number, status: JobStatus, resultUri?: string): void {
        const now = Date.now();
        const stmt = db.prepare(`
      UPDATE jobs 
      SET status = ?, resultUri = ?, updatedAt = ?
      WHERE jobId = ?
    `);

        stmt.run(status, resultUri || null, now, jobId);
    }

    getJobById(jobId: number): Job | undefined {
        const stmt = db.prepare("SELECT * FROM jobs WHERE jobId = ?");
        return stmt.get(jobId) as Job | undefined;
    }

    getJobsByAddress(address: string): Job[] {
        const stmt = db.prepare(`
      SELECT * FROM jobs 
      WHERE hirer = ? OR worker = ?
      ORDER BY createdAt DESC
    `);

        return stmt.all(address, address) as Job[];
    }

    getAllJobs(): Job[] {
        const stmt = db.prepare("SELECT * FROM jobs ORDER BY createdAt DESC");
        return stmt.all() as Job[];
    }
}

export const jobRepository = new JobRepository();
