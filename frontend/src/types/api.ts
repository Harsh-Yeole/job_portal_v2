export type UserRole = 'STUDENT' | 'RECRUITER';

export type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string | null;
  photoUrl: string | null;
  createdAt: string;
}

export interface ApiErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  phone?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponseData {
  user: User;
  accessToken?: string;
}

export interface Company {
  id: string;
  recruiterId: string;
  name: string;
  about: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CreateCompanyRequest {
  name: string;
  about?: string;
  metadata?: Record<string, unknown>;
}

export interface Job {
  id: string;
  companyId: string;
  recruiterId: string;
  title: string;
  description: string;
  salary: number;
  location: string;
  createdAt: string;
  company: {
    id: string;
    name: string;
    about: string;
  };
}

export interface RecommendedJob extends Job {
  distance: number;
  similarity: number;
}

export interface CreateJobRequest {
  companyId: string;
  title: string;
  description: string;
  salary: number;
  location: string;
}

export interface SearchJobsParams {
  q?: string;
  minSalary?: number;
  location?: string;
  limit?: number;
  offset?: number;
}

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  resumeUrl: string;
  status: ApplicationStatus;
  appliedAt: string;
}

export interface StudentApplication {
  id: string;
  status: ApplicationStatus;
  resumeUrl: string;
  appliedAt: string;
  job: {
    id: string;
    title: string;
    description: string;
    salary: number;
    location: string;
    createdAt: string;
  };
  company: {
    id: string;
    name: string;
    about: string;
  };
}

export interface JobApplicant {
  id: string;
  jobId: string;
  resumeUrl: string;
  status: ApplicationStatus;
  appliedAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    photoUrl: string | null;
  };
}

export interface UpdateApplicationStatusRequest {
  id: string;
  status: 'ACCEPTED' | 'REJECTED';
}
