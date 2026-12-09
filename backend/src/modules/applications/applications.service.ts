import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db';
import { applications, companies, jobs, users, type Application } from '../../db/schema';
import { enqueueApplicationStatusEmail } from '../../queues/email.queue';
import { uploadBufferToCloudinary } from '../../utils/cloudinary';
import { ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors';
import type { UpdateApplicationStatusInput } from './applications.schema';

export async function applyToJob(
  jobId: string,
  studentId: string,
  resumeFile: Express.Multer.File
): Promise<Application> {
  const job = await db.query.jobs.findFirst({
    where: eq(jobs.id, jobId),
    columns: { id: true },
  });

  if (!job) {
    throw new NotFoundError('Job not found');
  }

  const existingApplication = await db.query.applications.findFirst({
    where: and(
      eq(applications.jobId, jobId),
      eq(applications.studentId, studentId)
    ),
    columns: { id: true },
  });

  if (existingApplication) {
    throw new ConflictError('You have already applied to this job');
  }

  const uploaded = await uploadBufferToCloudinary(resumeFile.buffer, {
    folder: 'job-portal/resumes',
    resourceType: 'auto',
    publicId: `resume-${jobId}-${studentId}-${Date.now()}`,
  });

  const [created] = await db
    .insert(applications)
    .values({
      jobId,
      studentId,
      resumeUrl: uploaded.secure_url,
      status: 'PENDING',
    })
    .returning();

  return created;
}

export async function listMyApplications(studentId: string) {
  return db
    .select({
      id: applications.id,
      status: applications.status,
      resumeUrl: applications.resumeUrl,
      appliedAt: applications.appliedAt,
      job: {
        id: jobs.id,
        title: jobs.title,
        description: jobs.description,
        salary: jobs.salary,
        location: jobs.location,
        createdAt: jobs.createdAt,
      },
      company: {
        id: companies.id,
        name: companies.name,
        about: companies.about,
      },
    })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(applications.studentId, studentId))
    .orderBy(desc(applications.appliedAt));
}

export async function listJobApplications(jobId: string, recruiterId: string) {
  const job = await db.query.jobs.findFirst({
    where: eq(jobs.id, jobId),
    columns: { id: true, recruiterId: true },
  });

  if (!job) {
    throw new NotFoundError('Job not found');
  }

  if (job.recruiterId !== recruiterId) {
    throw new ForbiddenError('You do not have permission to view applications for this job');
  }

  return db
    .select({
      id: applications.id,
      jobId: applications.jobId,
      resumeUrl: applications.resumeUrl,
      status: applications.status,
      appliedAt: applications.appliedAt,
      student: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        photoUrl: users.photoUrl,
      },
    })
    .from(applications)
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.jobId, jobId))
    .orderBy(desc(applications.appliedAt));
}

export async function updateApplicationStatus(
  applicationId: string,
  recruiterId: string,
  input: UpdateApplicationStatusInput
): Promise<Application> {
  const [record] = await db
    .select({
      application: applications,
      jobTitle: jobs.title,
      jobRecruiterId: jobs.recruiterId,
      companyName: companies.name,
      studentName: users.name,
      studentEmail: users.email,
    })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.id, applicationId))
    .limit(1);

  if (!record) {
    throw new NotFoundError('Application not found');
  }

  if (record.jobRecruiterId !== recruiterId) {
    throw new ForbiddenError('You do not have permission to update this application');
  }

  const [updated] = await db
    .update(applications)
    .set({ status: input.status })
    .where(eq(applications.id, applicationId))
    .returning();

  await enqueueApplicationStatusEmail({
    to: record.studentEmail,
    studentName: record.studentName,
    jobTitle: record.jobTitle,
    companyName: record.companyName,
    status: input.status,
  });

  return updated;
}
