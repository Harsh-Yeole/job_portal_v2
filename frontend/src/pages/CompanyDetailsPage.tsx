import { ArrowLeft, Building2, Calendar } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import { useGetCompanyByIdQuery } from '@/store/companiesApi';

export function CompanyDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetCompanyByIdQuery(id, { skip: !id });

  const company = data?.data.company;
  const metadataEntries = company
    ? Object.entries(company.metadata ?? {}).filter(
        ([, val]) => val !== null && val !== undefined && String(val).trim() !== ''
      )
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
        <ArrowLeft className="size-4" />
        <span>Back</span>
      </Button>

      {isLoading && (
        <Card>
          <CardHeader className="space-y-3">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Could not load company</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Company not found')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/">Return to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {company && (
        <Card>
          <CardHeader className="space-y-2">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="size-6" />
                </div>
                <div>
                  <CardTitle className="text-2xl">{company.name}</CardTitle>
                  <CardDescription className="mt-1 flex items-center gap-1.5">
                    <Calendar className="size-3.5" />
                    <span>Joined {formatDate(company.createdAt)}</span>
                  </CardDescription>
                </div>
              </div>
              <Badge variant="secondary">Company Profile</Badge>
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                About
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {company.about || 'No company description provided.'}
              </p>
            </div>

            {metadataEntries.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Company Details
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {metadataEntries.map(([key, value]) => (
                    <div
                      key={key}
                      className="rounded-lg border bg-muted/30 px-4 py-3"
                    >
                      <p className="text-xs font-medium capitalize text-muted-foreground">
                        {key}
                      </p>
                      <p className="mt-1 text-sm font-medium break-words">
                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
