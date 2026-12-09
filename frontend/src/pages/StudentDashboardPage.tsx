import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  DollarSign,
  MapPin,
  Search,
  Sparkles,
  X,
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
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate, formatSalary } from '@/lib/format';
import { useAppSelector } from '@/store';
import { useSearchJobsQuery } from '@/store/jobsApi';
import type { SearchJobsParams } from '@/types/api';

const PAGE_SIZE = 12;

export function StudentDashboardPage() {
  const user = useAppSelector((state) => state.auth.user);

  const [qInput, setQInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [minSalaryInput, setMinSalaryInput] = useState('');

  const [filters, setFilters] = useState<SearchJobsParams>({
    limit: PAGE_SIZE,
    offset: 0,
  });

  const { data, isLoading, isFetching, error } = useSearchJobsQuery(filters);
  const jobs = data?.data.jobs ?? [];

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsedSalary = minSalaryInput.trim()
      ? Number(minSalaryInput.trim())
      : undefined;

    setFilters({
      q: qInput.trim() || undefined,
      location: locationInput.trim() || undefined,
      minSalary:
        parsedSalary !== undefined && !Number.isNaN(parsedSalary) && parsedSalary >= 0
          ? Math.floor(parsedSalary)
          : undefined,
      limit: PAGE_SIZE,
      offset: 0,
    });
  }

  function handleReset() {
    setQInput('');
    setLocationInput('');
    setMinSalaryInput('');
    setFilters({ limit: PAGE_SIZE, offset: 0 });
  }

  const hasActiveFilters = Boolean(
    filters.q || filters.location || filters.minSalary !== undefined
  );
  const currentOffset = filters.offset ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Explore Open Jobs</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.name}. Search openings using PostgreSQL full-text search
            and filters.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link to="/student/recommended">
            <Sparkles className="size-4 text-primary" />
            <span>Match with Resume (AI)</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleSearch}
            className="grid gap-3 md:grid-cols-[1fr_200px_180px_auto]"
          >
            <div className="relative">
              <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                placeholder="Keywords (e.g. TypeScript, Backend, React)"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="relative">
              <MapPin className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                placeholder="Location"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="relative">
              <DollarSign className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                type="number"
                min={0}
                placeholder="Min salary"
                value={minSalaryInput}
                onChange={(e) => setMinSalaryInput(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isFetching} className="w-full md:w-auto">
                Search
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleReset}
                  title="Clear filters"
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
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

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base">Failed to load jobs</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Could not fetch job openings')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !error && jobs.length === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">No matching jobs found</CardTitle>
            <CardDescription>
              Try adjusting your keywords, location, or minimum salary filter.
            </CardDescription>
          </CardHeader>
          {hasActiveFilters && (
            <CardFooter className="justify-center">
              <Button variant="outline" onClick={handleReset}>
                Reset filters
              </Button>
            </CardFooter>
          )}
        </Card>
      )}

      {!isLoading && !error && jobs.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <Card
                key={job.id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg leading-snug">
                        <Link
                          to={`/student/jobs/${job.id}`}
                          className="hover:text-primary hover:underline"
                        >
                          {job.title}
                        </Link>
                      </CardTitle>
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
                    <Badge variant="secondary" className="shrink-0 font-semibold">
                      {formatSalary(job.salary)}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {job.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {job.location}
                    </span>
                    <span>Posted {formatDate(job.createdAt)}</span>
                  </div>
                </CardContent>

                <CardFooter className="pt-2">
                  <Button asChild className="w-full" variant="outline">
                    <Link to={`/student/jobs/${job.id}`}>
                      <span>View details &amp; apply</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentOffset === 0 || isFetching}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  offset: Math.max(0, (prev.offset ?? 0) - PAGE_SIZE),
                }))
              }
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Showing {currentOffset + 1} – {currentOffset + jobs.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={jobs.length < PAGE_SIZE || isFetching}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  offset: (prev.offset ?? 0) + PAGE_SIZE,
                }))
              }
            >
              Next
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
