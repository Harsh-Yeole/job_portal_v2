import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, PlusCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/lib/error';
import { useGetMyCompaniesQuery } from '@/store/companiesApi';
import { useCreateJobMutation } from '@/store/jobsApi';

const createJobFormSchema = z.object({
  companyId: z.string().uuid('Please select a company'),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(20000),
  salary: z.coerce
    .number()
    .int('Salary must be a whole integer')
    .nonnegative('Salary must be 0 or greater'),
  location: z.string().trim().min(2, 'Location must be at least 2 characters').max(150),
});

type FieldErrors = Partial<
  Record<'companyId' | 'title' | 'description' | 'salary' | 'location', string>
>;

export function CreateJobPage() {
  const navigate = useNavigate();
  const { data: companiesData, isLoading: companiesLoading } = useGetMyCompaniesQuery();
  const [createJob, { isLoading: isCreating }] = useCreateJobMutation();

  const companies = companiesData?.data.companies ?? [];

  const [companyId, setCompanyId] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const selectedCompanyId = companyId || companies[0]?.id || '';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = createJobFormSchema.safeParse({
      companyId: selectedCompanyId,
      title,
      location,
      salary,
      description,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        companyId: fieldErrors.companyId?.[0],
        title: fieldErrors.title?.[0],
        location: fieldErrors.location?.[0],
        salary: fieldErrors.salary?.[0],
        description: fieldErrors.description?.[0],
      });
      return;
    }

    setErrors({});

    try {
      await createJob(parsed.data).unwrap();
      toast.success(
        'Job posted! Gemini embedding generation has been queued in BullMQ.'
      );
      navigate('/recruiter');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to post job'));
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/recruiter">
          <ArrowLeft className="size-4" />
          <span>Back to My Jobs</span>
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Post a New Job</h1>
        <p className="text-sm text-muted-foreground">
          Publishing a job automatically enqueues a BullMQ background job to compute its
          Gemini vector embedding.
        </p>
      </div>

      {!companiesLoading && companies.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Create a company first</CardTitle>
            <CardDescription>
              You need at least one company under your account before posting a job.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button asChild>
              <Link to="/recruiter/companies">Go to Companies</Link>
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} noValidate>
            <CardHeader>
              <CardTitle className="text-lg">Job Details</CardTitle>
              <CardDescription>
                Fill in the role requirements and compensation.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="job-company">Company</Label>
                <select
                  id="job-company"
                  value={selectedCompanyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  disabled={companiesLoading}
                  className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.companyId && (
                  <p className="text-xs text-destructive">{errors.companyId}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-title">Job title</Label>
                <Input
                  id="job-title"
                  placeholder="Senior Backend TypeScript Engineer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title && (
                  <p className="text-xs text-destructive">{errors.title}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="job-location">Location</Label>
                  <Input
                    id="job-location"
                    placeholder="Remote / San Francisco, CA"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-invalid={Boolean(errors.location)}
                  />
                  {errors.location && (
                    <p className="text-xs text-destructive">{errors.location}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="job-salary">Annual salary (USD)</Label>
                  <Input
                    id="job-salary"
                    type="number"
                    min={0}
                    placeholder="120000"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    aria-invalid={Boolean(errors.salary)}
                  />
                  {errors.salary && (
                    <p className="text-xs text-destructive">{errors.salary}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-description">Description</Label>
                <Textarea
                  id="job-description"
                  rows={6}
                  placeholder="Describe responsibilities, tech stack, and qualifications..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  aria-invalid={Boolean(errors.description)}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description}</p>
                )}
              </div>
            </CardContent>

            <CardFooter className="pt-6">
              <Button type="submit" disabled={isCreating || companiesLoading}>
                {isCreating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <PlusCircle className="size-4" />
                )}
                <span>{isCreating ? 'Publishing...' : 'Publish Job'}</span>
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}
    </div>
  );
}
