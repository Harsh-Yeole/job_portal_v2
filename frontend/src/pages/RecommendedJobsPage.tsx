import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  FileText,
  Loader2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { getApiErrorMessage } from '@/lib/error';
import { formatSalary } from '@/lib/format';
import { useRecommendJobsMutation } from '@/store/jobsApi';

export function RecommendedJobsPage() {
  const [recommendJobs, { data, isLoading }] = useRecommendJobsMutation();
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [limit, setLimit] = useState(10);

  const recommendedJobs = data?.data.jobs ?? [];

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.pdf', '.docx', '.txt'].includes(ext)) {
      toast.error('Supported resume formats: .pdf, .docx, .txt');
      return;
    }

    setResumeFile(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resumeFile) {
      toast.error('Please upload a resume first');
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);

    try {
      const res = await recommendJobs({ formData, limit }).unwrap();
      if (res.data.jobs.length === 0) {
        toast.info('No embedded jobs available yet to match against.');
      } else {
        toast.success(`Found ${res.data.jobs.length} matching job(s)!`);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to generate recommendations'));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          AI Resume Job Recommendations
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload your resume in memory (not stored in Cloudinary or the database) to find
          top jobs ranked by Gemini Embeddings &amp; pgvector cosine similarity.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="size-5 text-primary" />
              <span>Upload Resume for Instant Matching</span>
            </CardTitle>
            <CardDescription>
              Accepted formats: <code>.pdf</code>, <code>.docx</code>, <code>.txt</code>
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <div className="space-y-2">
              <Label htmlFor="recommend-resume">Resume file</Label>
              <Input
                id="recommend-resume"
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
              />
              {resumeFile && (
                <p className="flex items-center gap-1.5 text-xs text-primary">
                  <FileText className="size-3.5" />
                  <span>{resumeFile.name}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="recommend-limit">Max results</Label>
              <Input
                id="recommend-limit"
                type="number"
                min={1}
                max={50}
                value={limit}
                onChange={(e) =>
                  setLimit(Math.min(50, Math.max(1, Number(e.target.value) || 10)))
                }
              />
            </div>
          </CardContent>

          <CardFooter className="pt-4">
            <Button type="submit" disabled={isLoading || !resumeFile}>
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              <span>{isLoading ? 'Analyzing resume...' : 'Find Matching Jobs'}</span>
            </Button>
          </CardFooter>
        </form>
      </Card>

      {data && recommendedJobs.length === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">No embedded jobs matched yet</CardTitle>
            <CardDescription>
              Jobs appear here once recruiters post openings and the BullMQ embedding
              worker saves their vectors.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {recommendedJobs.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendedJobs.map((job) => {
            const matchPercent = Math.max(
              0,
              Math.min(100, Math.round(job.similarity * 100))
            );
            return (
              <Card
                key={job.id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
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
                    <Badge className="shrink-0 bg-primary/15 text-primary hover:bg-primary/20">
                      {matchPercent}% Match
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
                    <span className="font-medium text-foreground">
                      {formatSalary(job.salary)}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="pt-2">
                  <Button asChild variant="outline" className="w-full">
                    <Link to={`/student/jobs/${job.id}`}>
                      <span>View details &amp; apply</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
