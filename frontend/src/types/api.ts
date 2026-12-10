export type UserRole = 'STUDENT' | 'RECRUITER';

export type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string | null;
  photoUrl: string | null;
  bio?: string | null;
  college?: string | null;
  company?: string | null;
  interests?: string[];
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  role: UserRole;
  bio: string | null;
  college: string | null;
  company: string | null;
  interests: string[];
  photoUrl: string | null;
  createdAt: string;
}

export type ConnectionRelationStatus =
  | 'NONE'
  | 'PENDING_SENT'
  | 'PENDING_RECEIVED'
  | 'ACCEPTED';

export interface SearchUserResult extends PublicUser {
  connectionStatus: ConnectionRelationStatus;
  connectionId: string | null;
}

export interface SearchUsersResponseData {
  users: SearchUserResult[];
  total: number;
  page: number;
  limit: number;
}

export interface IncomingConnectionRequest {
  id: string;
  status: 'PENDING';
  createdAt: string;
  requester: PublicUser;
}

export interface PendingRequestsResponseData {
  requests: IncomingConnectionRequest[];
  pendingCount: number;
}

export interface AcceptedConnection {
  connectionId: string;
  connectedAt: string;
  user: PublicUser;
}

export interface FeedPost {
  id: string;
  authorId: string;
  content: string;
  mediaUrl: string | null;
  createdAt: string;
  updatedAt: string;
  author: PublicUser;
  likeCount: number;
  commentCount: number;
  isLikedByMe: boolean;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: string;
  author: PublicUser;
}

export interface PublicProfileData {
  user: PublicUser;
  connectionStatus: ConnectionRelationStatus;
  connectionId: string | null;
  connectionCount: number;
  posts: FeedPost[];
}

export interface UpdateProfileJsonPayload {
  name?: string;
  phone?: string | null;
  bio?: string | null;
  college?: string | null;
  company?: string | null;
  interests?: string[];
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
