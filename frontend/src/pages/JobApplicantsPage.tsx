import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Mail,
  Phone,
  X,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate, formatSalary } from '@/lib/format';
import {
  useGetJobApplicationsQuery,
  useUpdateApplicationStatusMutation,
} from '@/store/applicationsApi';
import { useGetJobByIdQuery } from '@/store/jobsApi';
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

export function JobApplicantsPage() {
  const { id: jobId = '' } = useParams<{ id: string }>();
  const { data: jobData } = useGetJobByIdQuery(jobId, { skip: !jobId });
  const { data, isLoading, error } = useGetJobApplicationsQuery(jobId, {
    skip: !jobId,
  });
  const [updateStatus] = useUpdateApplicationStatusMutation();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const job = jobData?.data.job;
  const applicants = data?.data.applications ?? [];

  async function handleDecision(
    applicationId: string,
    status: 'ACCEPTED' | 'REJECTED'
  ) {
    setUpdatingId(applicationId);
    try {
      await updateStatus({ id: applicationId, status }).unwrap();
      toast.success(
        `Application ${status.toLowerCase()}. Email notification queued via BullMQ.`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update application status'));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/recruiter">
          <ArrowLeft className="size-4" />
          <span>Back to My Jobs</span>
        </Link>
      </Button>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {job ? `Applicants for ${job.title}` : 'Job Applicants'}
        </h1>
        {job && (
          <p className="text-sm text-muted-foreground">
            {job.company.name} · {job.location} · {formatSalary(job.salary)}
          </p>
        )}
      </div>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader className="space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base">Unable to load applicants</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Could not fetch applications for this job')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !error && applicants.length === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">No applicants yet</CardTitle>
            <CardDescription>
              Candidates who apply to this opening will appear here.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !error && applicants.length > 0 && (
        <div className="space-y-4">
          {applicants.map((item) => {
            const isBusy = updatingId === item.id;
            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5">
                    <UserAvatar
                      name={item.student.name}
                      photoUrl={item.student.photoUrl}
                      size="md"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">
                          {item.student.name}
                        </CardTitle>
                        <StatusBadge status={item.status} />
                      </div>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="size-3.5" />
                          {item.student.email}
                        </span>
                        {item.student.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="size-3.5" />
                            {item.student.phone}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3.5" />
                          Applied {formatDate(item.appliedAt)}
                        </span>
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <a href={item.resumeUrl} target="_blank" rel="noreferrer">
                        <span>Resume</span>
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Button>

                    <Button
                      size="sm"
                      variant={item.status === 'ACCEPTED' ? 'default' : 'outline'}
                      disabled={isBusy || item.status === 'ACCEPTED'}
                      onClick={() => handleDecision(item.id, 'ACCEPTED')}
                    >
                      {isBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Check className="size-3.5" />
                      )}
                      <span>Accept</span>
                    </Button>

                    <Button
                      size="sm"
                      variant={item.status === 'REJECTED' ? 'destructive' : 'outline'}
                      disabled={isBusy || item.status === 'REJECTED'}
                      onClick={() => handleDecision(item.id, 'REJECTED')}
                    >
                      {isBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <X className="size-3.5" />
                      )}
                      <span>Reject</span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="hidden" />
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
