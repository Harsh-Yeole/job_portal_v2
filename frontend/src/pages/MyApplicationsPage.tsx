import {
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  Search,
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
import { useGetMyApplicationsQuery } from '@/store/applicationsApi';
import type { ApplicationStatus } from '@/types/api';

function StatusBadge({ status }: { status: ApplicationStatus }) {
  if (status === 'ACCEPTED') {
    return (
      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
        ACCEPTED
      </Badge>
    );
  }
  if (status === 'REJECTED') {
    return <Badge variant="destructive">REJECTED</Badge>;
  }
  return <Badge variant="secondary">PENDING</Badge>;
}

export function MyApplicationsPage() {
  const { data, isLoading, error } = useGetMyApplicationsQuery();
  const applications = data?.data.applications ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
          <p className="text-sm text-muted-foreground">
            Track the status of every job you have applied to.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/student">
            <Search className="size-4" />
            <span>Browse More Jobs</span>
          </Link>
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader className="space-y-2">
                <Skeleton className="h-5 w-56" />
                <Skeleton className="h-4 w-36" />
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base">Failed to load applications</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Could not load your applications')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !error && applications.length === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">No applications yet</CardTitle>
            <CardDescription>
              Explore open positions or use AI Resume Match to find your next role.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button asChild>
              <Link to="/student">Explore Jobs</Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      {!isLoading && !error && applications.length > 0 && (
        <div className="space-y-4">
          {applications.map((app) => (
            <Card key={app.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">
                    <Link
                      to={`/student/jobs/${app.job.id}`}
                      className="hover:text-primary hover:underline"
                    >
                      {app.job.title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="flex flex-wrap items-center gap-3">
                    <Link
                      to={`/companies/${app.company.id}`}
                      className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
                    >
                      <Building2 className="size-3.5" />
                      {app.company.name}
                    </Link>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {app.job.location}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatSalary(app.job.salary)}
                    </span>
                  </CardDescription>
                </div>

                <StatusBadge status={app.status} />
              </CardHeader>

              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5" />
                  Applied on {formatDate(app.appliedAt)}
                </span>

                <a
                  href={app.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span>View Submitted Resume</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
