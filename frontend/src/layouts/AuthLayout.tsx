import { BriefcaseBusiness, ShieldCheck, Sparkles } from 'lucide-react';
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-slate-950 p-10 text-slate-50 lg:flex">
        <div className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BriefcaseBusiness className="size-5" />
          </div>
          <span>Job Portal</span>
        </div>

        <div className="space-y-6 max-w-md">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Connect top talent with high-impact opportunities.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Search open roles with full-text search, match resumes with AI embeddings, and
            manage hiring pipelines in one unified workspace.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-indigo-400" />
              <div>
                <p className="text-sm font-medium text-white">AI Resume Matching</p>
                <p className="text-xs text-slate-400">
                  Vector-powered recommendations rank openings by semantic fit.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-white">Role-Based Workspaces</p>
                <p className="text-xs text-slate-400">
                  Dedicated experiences for Students and Recruiters backed by HTTP-only JWTs.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Modular Monolith · Express v5 + React + RTK Query
        </p>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BriefcaseBusiness className="size-4" />
          </div>
          <span className="text-lg font-semibold">Job Portal</span>
        </div>
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
