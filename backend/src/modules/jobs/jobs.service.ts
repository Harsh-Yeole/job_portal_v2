import {
  and,
  asc,
  cosineDistance,
  desc,
  eq,
  gte,
  ilike,
  isNotNull,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from '../../db';
import { companies, jobs } from '../../db/schema';
import { enqueueJobEmbedding } from '../../queues/jobEmbedding.queue';
import { generateEmbedding } from '../../utils/embeddings';
import { ForbiddenError, NotFoundError } from '../../utils/errors';
import { extractResumeText } from '../../utils/resumeParser';
import type { CreateJobInput, SearchJobsQuery } from './jobs.schema';

export interface JobWithCompany {
  id: string;
  companyId: string;
  recruiterId: string;
  title: string;
  description: string;
  salary: number;
  location: string;
  createdAt: Date;
  company: {
    id: string;
    name: string;
    about: string;
  };
}

export interface RecommendedJobResult extends JobWithCompany {
  distance: number;
  similarity: number;
}

const jobPublicSelect = {
  id: jobs.id,
  companyId: jobs.companyId,
  recruiterId: jobs.recruiterId,
  title: jobs.title,
  description: jobs.description,
  salary: jobs.salary,
  location: jobs.location,
  createdAt: jobs.createdAt,
  company: {
    id: companies.id,
    name: companies.name,
    about: companies.about,
  },
};

export async function createJob(recruiterId: string, input: CreateJobInput) {
  const company = await db.query.companies.findFirst({
    where: eq(companies.id, input.companyId),
  });

  if (!company) {
    throw new NotFoundError('Company not found');
  }

  if (company.recruiterId !== recruiterId) {
    throw new ForbiddenError('You can only post jobs for companies you own');
  }

  const [created] = await db
    .insert(jobs)
    .values({
      companyId: input.companyId,
      recruiterId,
      title: input.title,
      description: input.description,
      salary: input.salary,
      location: input.location,
    })
    .returning({
      id: jobs.id,
      companyId: jobs.companyId,
      recruiterId: jobs.recruiterId,
      title: jobs.title,
      description: jobs.description,
      salary: jobs.salary,
      location: jobs.location,
      createdAt: jobs.createdAt,
    });

  await enqueueJobEmbedding({
    jobId: created.id,
    title: created.title,
    description: created.description,
    location: created.location,
    companyName: company.name,
  });

  return {
    ...created,
    company: {
      id: company.id,
      name: company.name,
      about: company.about,
    },
  };
}

export async function listRecruiterJobs(recruiterId: string): Promise<JobWithCompany[]> {
  return db
    .select(jobPublicSelect)
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.recruiterId, recruiterId))
    .orderBy(desc(jobs.createdAt));
}

export async function searchJobs(query: SearchJobsQuery): Promise<JobWithCompany[]> {
  const conditions: SQL[] = [];

  const tsVector = sql`to_tsvector('english', coalesce(${jobs.title}, '') || ' ' || coalesce(${jobs.description}, ''))`;
  const searchTerm = query.q?.trim();
  const tsQuery = searchTerm ? sql`websearch_to_tsquery('english', ${searchTerm})` : null;

  if (tsQuery) {
    conditions.push(sql`${tsVector} @@ ${tsQuery}`);
  }

  if (query.minSalary !== undefined) {
    conditions.push(gte(jobs.salary, query.minSalary));
  }

  if (query.location) {
    conditions.push(ilike(jobs.location, `%${query.location}%`));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const baseQuery = db
    .select(jobPublicSelect)
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(whereClause);

  if (tsQuery) {
    return baseQuery
      .orderBy(desc(sql`ts_rank(${tsVector}, ${tsQuery})`), desc(jobs.createdAt))
      .limit(query.limit)
      .offset(query.offset);
  }

  return baseQuery
    .orderBy(desc(jobs.createdAt))
    .limit(query.limit)
    .offset(query.offset);
}

export async function getJobById(jobId: string): Promise<JobWithCompany> {
  const [job] = await db
    .select(jobPublicSelect)
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.id, jobId))
    .limit(1);

  if (!job) {
    throw new NotFoundError('Job not found');
  }

  return job;
}

export async function recommendJobsForResume(
  resumeFile: Express.Multer.File,
  limit: number
): Promise<RecommendedJobResult[]> {
  const resumeText = await extractResumeText(resumeFile);
  const resumeEmbedding = await generateEmbedding(resumeText);

  const distanceExpr = cosineDistance(jobs.jobEmbedding, resumeEmbedding);

  const rows = await db
    .select({
      ...jobPublicSelect,
      distance: sql<number>`${distanceExpr}`,
      similarity: sql<number>`1 - (${distanceExpr})`,
    })
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(isNotNull(jobs.jobEmbedding))
    .orderBy(asc(distanceExpr))
    .limit(limit);

  return rows;
}
