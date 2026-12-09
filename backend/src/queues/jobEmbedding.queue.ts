import { Queue, Worker, type Job as BullJob } from 'bullmq';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { jobs } from '../db/schema';
import { generateEmbedding } from '../utils/embeddings';
import { createRedisConnection, queueRedisConnection } from './connection';

export const JOB_EMBEDDING_QUEUE_NAME = 'job-embedding';

export interface JobEmbeddingPayload {
  jobId: string;
  title: string;
  description: string;
  location: string;
  companyName?: string;
}

export const jobEmbeddingQueue = new Queue<JobEmbeddingPayload>(JOB_EMBEDDING_QUEUE_NAME, {
  connection: queueRedisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function enqueueJobEmbedding(payload: JobEmbeddingPayload): Promise<void> {
  await jobEmbeddingQueue.add('generate-job-embedding', payload, {
    jobId: `job-embedding-${payload.jobId}`,
  });
}

export function createJobEmbeddingWorker(): Worker<JobEmbeddingPayload> {
  const worker = new Worker<JobEmbeddingPayload>(
    JOB_EMBEDDING_QUEUE_NAME,
    async (bullJob: BullJob<JobEmbeddingPayload>) => {
      const { jobId, title, description, location, companyName } = bullJob.data;

      const textToEmbed = [
        `Title: ${title}`,
        companyName ? `Company: ${companyName}` : '',
        `Location: ${location}`,
        `Description: ${description}`,
      ]
        .filter(Boolean)
        .join('\n');

      const embedding = await generateEmbedding(textToEmbed);

      await db
        .update(jobs)
        .set({ jobEmbedding: embedding })
        .where(eq(jobs.id, jobId));
    },
    {
      connection: createRedisConnection(),
      concurrency: 5,
    }
  );

  worker.on('completed', (job) => {
    console.log(`[job-embedding] Completed embedding for job ${job.data.jobId}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[job-embedding] Failed for job ${job?.data?.jobId ?? 'unknown'}:`, err);
  });

  return worker;
}
