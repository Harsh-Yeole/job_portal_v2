import { Queue, Worker, type Job as BullJob } from 'bullmq';
import { sendEmail } from '../utils/mailer';
import { createRedisConnection, queueRedisConnection } from './connection';

export const EMAIL_QUEUE_NAME = 'email-notifications';

export interface ApplicationStatusEmailPayload {
  to: string;
  studentName: string;
  jobTitle: string;
  companyName: string;
  status: 'ACCEPTED' | 'REJECTED';
}

export const emailQueue = new Queue<ApplicationStatusEmailPayload>(EMAIL_QUEUE_NAME, {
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

export async function enqueueApplicationStatusEmail(
  payload: ApplicationStatusEmailPayload
): Promise<void> {
  await emailQueue.add('application-status-update', payload);
}

export function createEmailWorker(): Worker<ApplicationStatusEmailPayload> {
  const worker = new Worker<ApplicationStatusEmailPayload>(
    EMAIL_QUEUE_NAME,
    async (bullJob: BullJob<ApplicationStatusEmailPayload>) => {
      const { to, studentName, jobTitle, companyName, status } = bullJob.data;
      const readableStatus = status === 'ACCEPTED' ? 'Accepted' : 'Rejected';

      const subject = `Application ${readableStatus}: ${jobTitle} at ${companyName}`;
      const text = [
        `Hi ${studentName},`,
        '',
        `Your application for the "${jobTitle}" position at ${companyName} has been ${readableStatus.toLowerCase()}.`,
        '',
        status === 'ACCEPTED'
          ? 'Congratulations! The recruiter may reach out with next steps shortly.'
          : 'Thank you for applying, and we wish you the best in your job search.',
        '',
        'Best regards,',
        'Job Portal Team',
      ].join('\n');

      const html = `
        <p>Hi ${studentName},</p>
        <p>Your application for the <strong>${jobTitle}</strong> position at <strong>${companyName}</strong> has been <strong>${readableStatus.toLowerCase()}</strong>.</p>
        <p>${
          status === 'ACCEPTED'
            ? 'Congratulations! The recruiter may reach out with next steps shortly.'
            : 'Thank you for applying, and we wish you the best in your job search.'
        }</p>
        <p>Best regards,<br/>Job Portal Team</p>
      `;

      await sendEmail({ to, subject, text, html });
    },
    {
      connection: createRedisConnection(),
      concurrency: 5,
    }
  );

  worker.on('completed', (job) => {
    console.log(`[email-notifications] Sent status email to ${job.data.to}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[email-notifications] Failed for ${job?.data?.to ?? 'unknown'}:`, err);
  });

  return worker;
}
