import type { Worker } from 'bullmq';
import { createEmailWorker } from './email.queue';
import { createJobEmbeddingWorker } from './jobEmbedding.queue';

export interface ActiveWorkers {
  jobEmbeddingWorker: Worker;
  emailWorker: Worker;
  close: () => Promise<void>;
}

export function startWorkers(): ActiveWorkers {
  const jobEmbeddingWorker = createJobEmbeddingWorker();
  const emailWorker = createEmailWorker();

  jobEmbeddingWorker.on('error', (err) => {
    console.error('[job-embedding] Worker error:', err.message);
  });
  emailWorker.on('error', (err) => {
    console.error('[email-notifications] Worker error:', err.message);
  });

  return {
    jobEmbeddingWorker,
    emailWorker,
    close: async () => {
      await Promise.all([jobEmbeddingWorker.close(), emailWorker.close()]);
    },
  };
}
