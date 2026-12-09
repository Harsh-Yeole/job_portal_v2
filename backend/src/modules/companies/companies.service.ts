import { desc, eq } from 'drizzle-orm';
import { db } from '../../db';
import { companies, type Company } from '../../db/schema';
import { NotFoundError } from '../../utils/errors';
import type { CreateCompanyInput } from './companies.schema';

export async function createCompany(
  recruiterId: string,
  input: CreateCompanyInput
): Promise<Company> {
  const [company] = await db
    .insert(companies)
    .values({
      recruiterId,
      name: input.name,
      about: input.about,
      metadata: input.metadata,
    })
    .returning();

  return company;
}

export async function listRecruiterCompanies(recruiterId: string): Promise<Company[]> {
  return db
    .select()
    .from(companies)
    .where(eq(companies.recruiterId, recruiterId))
    .orderBy(desc(companies.createdAt));
}

export async function getCompanyById(companyId: string): Promise<Company> {
  const company = await db.query.companies.findFirst({
    where: eq(companies.id, companyId),
  });

  if (!company) {
    throw new NotFoundError('Company not found');
  }

  return company;
}
