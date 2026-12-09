import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  FileUp,
  Loader2,
  MapPin,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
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
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate, formatSalary } from '@/lib/format';
import {
  useApplyToJobMutation,
  useGetMyApplicationsQuery,
} from '@/store/applicationsApi';
import { useGetJobByIdQuery } from '@/store/jobsApi';

export function JobDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data, isLoading, error } = useGetJobByIdQuery(id, { skip: !id });
  const { data: myAppsData } = useGetMyApplicationsQuery();
  const [applyToJob, { isLoading: isApplying }] = useApplyToJobMutation();

  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const job = data?.data.job;
  const existingApplication = myAppsData?.data.applications.find(
    (app) => app.job.id === id
  );

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.pdf', '.docx', '.txt'].includes(ext)) {
      toast.error('Please upload a .pdf, .docx, or .txt resume file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Resume file must be under 10 MB');
      return;
    }

    setResumeFile(file);
  }

  async function handleApply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resumeFile) {
      toast.error('Please choose a resume file first');
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);

    try {
      await applyToJob({ jobId: id, formData }).unwrap();
      toast.success('Application submitted successfully!');
      setResumeFile(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit application'));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/student">
          <ArrowLeft className="size-4" />
          <span>Back to Jobs</span>
        </Link>
      </Button>

      {isLoading && (
        <Card>
          <CardHeader className="space-y-3">
            <Skeleton className="h-7 w-72" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Unable to load job</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Job opening not found')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {job && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-2xl">{job.title}</CardTitle>
                  <CardDescription className="mt-1.5 flex items-center gap-1.5 text-sm">
                    <Building2 className="size-4" />
                    <Link
                      to={`/companies/${job.company.id}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {job.company.name}
                    </Link>
                  </CardDescription>
                </div>
                <Badge className="text-sm font-semibold">
                  {formatSalary(job.salary)}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <DollarSign className="size-3.5" />
                  {formatSalary(job.salary)} / yr
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5" />
                  Posted {formatDate(job.createdAt)}
                </span>
              </div>
            </CardHeader>

            <Separator />

            <CardContent className="space-y-6 pt-6">
              <div className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Job Description
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed">
                  {job.description}
                </p>
              </div>

              {job.company.about && (
                <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
                  <h3 className="text-sm font-semibold">About {job.company.name}</h3>
                  <p className="text-sm text-muted-foreground">{job.company.about}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg">Apply for this role</CardTitle>
              <CardDescription>
                Upload your resume (.pdf, .docx, or .txt) to submit your application.
              </CardDescription>
            </CardHeader>

            {existingApplication ? (
              <CardContent className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-medium text-emerald-900 dark:text-emerald-200">
                      Already Applied
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Status:{' '}
                      <Badge variant="outline" className="ml-1">
                        {existingApplication.status}
                      </Badge>
                    </p>
                  </div>
                </div>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/student/applications">View My Applications</Link>
                </Button>
              </CardContent>
            ) : (
              <form onSubmit={handleApply}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="apply-resume">Resume file</Label>
                    <Input
                      id="apply-resume"
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileChange}
                    />
                    {resumeFile && (
                      <p className="text-xs text-primary">
                        Selected: {resumeFile.name}
                      </p>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="pt-4">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isApplying || !resumeFile}
                  >
                    {isApplying ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <FileUp className="size-4" />
                    )}
                    <span>{isApplying ? 'Submitting...' : 'Submit Application'}</span>
                  </Button>
                </CardFooter>
              </form>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
