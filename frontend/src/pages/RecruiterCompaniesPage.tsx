import { useState, type FormEvent } from 'react';
import { Building2, Calendar, ExternalLink, Loader2, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import {
  useCreateCompanyMutation,
  useGetMyCompaniesQuery,
} from '@/store/companiesApi';

const createCompanyFormSchema = z.object({
  name: z.string().trim().min(2, 'Company name must be at least 2 characters').max(150),
  about: z.string().trim().max(5000),
  website: z.string().trim(),
  industry: z.string().trim(),
  size: z.string().trim(),
});

export function RecruiterCompaniesPage() {
  const { data, isLoading, error } = useGetMyCompaniesQuery();
  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();

  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [size, setSize] = useState('');
  const [errors, setErrors] = useState<{ name?: string; about?: string }>({});

  const companies = data?.data.companies ?? [];

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = createCompanyFormSchema.safeParse({
      name,
      about,
      website,
      industry,
      size,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        name: fieldErrors.name?.[0],
        about: fieldErrors.about?.[0],
      });
      return;
    }

    setErrors({});

    const metadata: Record<string, unknown> = {};
    if (parsed.data.website) metadata.website = parsed.data.website;
    if (parsed.data.industry) metadata.industry = parsed.data.industry;
    if (parsed.data.size) metadata.size = parsed.data.size;

    try {
      await createCompany({
        name: parsed.data.name,
        about: parsed.data.about,
        metadata,
      }).unwrap();

      toast.success('Company created successfully!');
      setName('');
      setAbout('');
      setWebsite('');
      setIndustry('');
      setSize('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create company'));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Companies</h1>
        <p className="text-sm text-muted-foreground">
          Create and manage the organizations you hire for.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <PlusCircle className="size-5 text-primary" />
              <span>Create Company</span>
            </CardTitle>
            <CardDescription>
              Add a new company profile before posting jobs for it.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit} noValidate>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company name</Label>
                <Input
                  id="company-name"
                  placeholder="Acme Cloud Inc."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-about">About</Label>
                <Textarea
                  id="company-about"
                  placeholder="What does your company build?"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="company-industry">Industry</Label>
                  <Input
                    id="company-industry"
                    placeholder="FinTech, SaaS..."
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-size">Team size</Label>
                  <Input
                    id="company-size"
                    placeholder="50-200"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-website">Website</Label>
                <Input
                  id="company-website"
                  placeholder="https://example.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
            </CardContent>

            <CardFooter className="pt-6">
              <Button type="submit" className="w-full" disabled={isCreating}>
                {isCreating && <Loader2 className="size-4 animate-spin" />}
                <span>{isCreating ? 'Creating...' : 'Create Company'}</span>
              </Button>
            </CardFooter>
          </form>
        </Card>

        <div className="space-y-4">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <Card key={idx}>
                  <CardHeader className="space-y-2">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-4 w-full" />
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}

          {error && (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="text-base">Failed to load companies</CardTitle>
                <CardDescription>
                  {getApiErrorMessage(error, 'Could not fetch your companies')}
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {!isLoading && !error && companies.length === 0 && (
            <Card className="border-dashed">
              <CardHeader className="text-center">
                <CardTitle className="text-base">No companies yet</CardTitle>
                <CardDescription>
                  Use the form on the left to register your first company.
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {!isLoading &&
            !error &&
            companies.map((company) => (
              <Card key={company.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Building2 className="size-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{company.name}</CardTitle>
                      <CardDescription className="mt-1 flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        <span>Created {formatDate(company.createdAt)}</span>
                      </CardDescription>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/companies/${company.id}`}>
                      <span>Details</span>
                      <ExternalLink className="size-3.5" />
                    </Link>
                  </Button>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {company.about || 'No description added yet.'}
                  </p>
                  {Object.keys(company.metadata ?? {}).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(company.metadata).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md border bg-muted/40 px-2.5 py-1 text-xs"
                        >
                          <span className="font-medium capitalize">{k}:</span>{' '}
                          {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    </div>
  );
}
