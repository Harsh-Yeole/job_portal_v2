import {
  BriefcaseBusiness,
  Building2,
  Calendar,
  MapPin,
  PlusCircle,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate, formatSalary } from '@/lib/format';
import { useAppSelector } from '@/store';
import { useGetMyCompaniesQuery } from '@/store/companiesApi';
import { useGetMyJobsQuery } from '@/store/jobsApi';

export function RecruiterDashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const { data: jobsData, isLoading: jobsLoading, error: jobsError } = useGetMyJobsQuery();
  const { data: companiesData } = useGetMyCompaniesQuery();

  const jobs = jobsData?.data.jobs ?? [];
  const companiesCount = companiesData?.data.companies.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recruiter Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.name}. Manage your companies, job openings, and
            applicants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/recruiter/companies">
              <Building2 className="size-4" />
              <span>Manage Companies</span>
            </Link>
          </Button>
          <Button asChild>
            <Link to="/recruiter/jobs/new">
              <PlusCircle className="size-4" />
              <span>Post a Job</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Job Postings
            </CardTitle>
            <BriefcaseBusiness className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{jobs.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Your Companies
            </CardTitle>
            <Building2 className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{companiesCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">Your Posted Jobs</h2>

        {jobsLoading && (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, idx) => (
              <Card key={idx}>
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-32" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {jobsError && (
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-base">Failed to load your jobs</CardTitle>
              <CardDescription>
                {getApiErrorMessage(jobsError, 'Could not fetch recruiter jobs')}
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {!jobsLoading && !jobsError && jobs.length === 0 && (
          <Card className="border-dashed">
            <CardHeader className="text-center">
              <CardTitle className="text-base">No jobs posted yet</CardTitle>
              <CardDescription>
                Create a company first, then publish your first job opening.
              </CardDescription>
            </CardHeader>
            <CardFooter className="justify-center gap-3">
              <Button asChild variant="outline">
                <Link to="/recruiter/companies">Create Company</Link>
              </Button>
              <Button asChild>
                <Link to="/recruiter/jobs/new">Post a Job</Link>
              </Button>
            </CardFooter>
          </Card>
        )}

        {!jobsLoading && !jobsError && jobs.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <Card key={job.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">{job.title}</CardTitle>
                      <CardDescription className="mt-1 flex items-center gap-1.5">
                        <Building2 className="size-3.5" />
                        <Link
                          to={`/companies/${job.company.id}`}
                          className="hover:text-foreground hover:underline"
                        >
                          {job.company.name}
                        </Link>
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">{formatSalary(job.salary)}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {job.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" />
                      Posted {formatDate(job.createdAt)}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="pt-2">
                  <Button asChild variant="outline" className="w-full">
                    <Link to={`/recruiter/jobs/${job.id}/applications`}>
                      <Users className="size-4" />
                      <span>View Applicants</span>
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
