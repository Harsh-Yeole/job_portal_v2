import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signup: vi.fn(),
  login: vi.fn(),
  refreshSession: vi.fn(),
  revokeRefreshToken: vi.fn(),
  getMyProfile: vi.fn(),
  updateMyProfile: vi.fn(),
  searchUsers: vi.fn(),
  getPublicUserProfile: vi.fn(),
  sendConnectionRequest: vi.fn(),
  listIncomingRequests: vi.fn(),
  respondToConnectionRequest: vi.fn(),
  deleteConnection: vi.fn(),
  listAcceptedConnections: vi.fn(),
  createPost: vi.fn(),
  getFeed: vi.fn(),
  deletePost: vi.fn(),
  togglePostLike: vi.fn(),
  listPostComments: vi.fn(),
  createPostComment: vi.fn(),
  createCompany: vi.fn(),
  listRecruiterCompanies: vi.fn(),
  getCompanyById: vi.fn(),
  createJob: vi.fn(),
  listRecruiterJobs: vi.fn(),
  searchJobs: vi.fn(),
  getJobById: vi.fn(),
  recommendJobsForResume: vi.fn(),
  applyToJob: vi.fn(),
  listMyApplications: vi.fn(),
  listJobApplications: vi.fn(),
  updateApplicationStatus: vi.fn(),
}));

vi.mock('../queues/connection', () => ({
  createRedisConnection: vi.fn(),
  queueRedisConnection: { quit: vi.fn() },
}));

vi.mock('../queues/jobEmbedding.queue', () => ({
  enqueueJobEmbedding: vi.fn(),
  jobEmbeddingQueue: {},
  createJobEmbeddingWorker: vi.fn(),
}));

vi.mock('../queues/email.queue', () => ({
  enqueueApplicationStatusEmail: vi.fn(),
  emailQueue: {},
  createEmailWorker: vi.fn(),
}));

vi.mock('../modules/auth/auth.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../modules/auth/auth.service')>();
  return {
    ...actual,
    signup: mocks.signup,
    login: mocks.login,
    refreshSession: mocks.refreshSession,
    revokeRefreshToken: mocks.revokeRefreshToken,
  };
});

vi.mock('../modules/users/users.service', () => ({
  getMyProfile: mocks.getMyProfile,
  updateMyProfile: mocks.updateMyProfile,
  searchUsers: mocks.searchUsers,
  getPublicUserProfile: mocks.getPublicUserProfile,
}));

vi.mock('../modules/connections/connections.service', () => ({
  sendConnectionRequest: mocks.sendConnectionRequest,
  listIncomingRequests: mocks.listIncomingRequests,
  respondToConnectionRequest: mocks.respondToConnectionRequest,
  deleteConnection: mocks.deleteConnection,
  listAcceptedConnections: mocks.listAcceptedConnections,
}));

vi.mock('../modules/posts/posts.service', () => ({
  createPost: mocks.createPost,
  getFeed: mocks.getFeed,
  deletePost: mocks.deletePost,
  togglePostLike: mocks.togglePostLike,
  listPostComments: mocks.listPostComments,
  createPostComment: mocks.createPostComment,
}));

vi.mock('../modules/companies/companies.service', () => ({
  createCompany: mocks.createCompany,
  listRecruiterCompanies: mocks.listRecruiterCompanies,
  getCompanyById: mocks.getCompanyById,
}));

vi.mock('../modules/jobs/jobs.service', () => ({
  createJob: mocks.createJob,
  listRecruiterJobs: mocks.listRecruiterJobs,
  searchJobs: mocks.searchJobs,
  getJobById: mocks.getJobById,
  recommendJobsForResume: mocks.recommendJobsForResume,
}));

vi.mock('../modules/applications/applications.service', () => ({
  applyToJob: mocks.applyToJob,
  listMyApplications: mocks.listMyApplications,
  listJobApplications: mocks.listJobApplications,
  updateApplicationStatus: mocks.updateApplicationStatus,
}));

import { createApp } from '../app';
import { PUBLIC_USER_FIELDS } from '../modules/users/users.public';
import { hashPassword, hashToken, verifyPassword } from '../utils/crypto';
import { signAccessToken, verifyAccessToken } from '../utils/jwt';
import { extractResumeText } from '../utils/resumeParser';

describe('Job Portal API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('responds to GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  it('validates signup payload and sets HTTP-only cookies on success', async () => {
    const invalidRes = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'not-an-email', password: 'short' });
    expect(invalidRes.status).toBe(422);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');

    mocks.signup.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'student@example.com',
        role: 'STUDENT',
        name: 'Alice',
        phone: null,
        photoUrl: null,
        createdAt: new Date().toISOString(),
      },
      accessToken: 'access.token.value',
      refreshToken: 'refresh.token.value',
    });

    const res = await request(app).post('/api/auth/signup').send({
      email: 'student@example.com',
      password: 'Password123!',
      role: 'STUDENT',
      name: 'Alice',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('student@example.com');
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('access_token=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refresh_token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('enforces auth and RBAC on recruiter and student routes', async () => {
    const unauth = await request(app).post('/api/companies').send({ name: 'Acme' });
    expect(unauth.status).toBe(401);

    const studentToken = signAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      email: 'student@example.com',
      role: 'STUDENT',
    });

    const forbiddenForStudent = await request(app)
      .post('/api/companies')
      .set('Cookie', [`access_token=${studentToken}`])
      .send({ name: 'Acme' });
    expect(forbiddenForStudent.status).toBe(403);

    const recruiterToken = signAccessToken({
      sub: '22222222-2222-4222-8222-222222222222',
      email: 'recruiter@example.com',
      role: 'RECRUITER',
    });

    const forbiddenForRecruiter = await request(app)
      .get('/api/applications/me')
      .set('Cookie', [`access_token=${recruiterToken}`]);
    expect(forbiddenForRecruiter.status).toBe(403);
  });

  it('parses search query params on GET /api/jobs in Express v5', async () => {
    mocks.searchJobs.mockResolvedValue([]);

    const res = await request(app).get('/api/jobs?q=typescript&minSalary=100000&location=Remote');
    expect(res.status).toBe(200);
    expect(mocks.searchJobs).toHaveBeenCalledWith({
      q: 'typescript',
      minSalary: 100000,
      location: 'Remote',
      limit: 20,
      offset: 0,
    });
  });

  it('allows student to upload in-memory resume to POST /api/jobs/recommended', async () => {
    const studentToken = signAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      email: 'student@example.com',
      role: 'STUDENT',
    });

    mocks.recommendJobsForResume.mockResolvedValue([
      {
        id: '33333333-3333-4333-8333-333333333333',
        title: 'Backend Engineer',
        similarity: 0.91,
      },
    ]);

    const res = await request(app)
      .post('/api/jobs/recommended?limit=5')
      .set('Cookie', [`access_token=${studentToken}`])
      .attach('resume', Buffer.from('TypeScript Node.js PostgreSQL developer'), 'resume.txt');

    expect(res.status).toBe(200);
    expect(res.body.data.jobs).toHaveLength(1);
    expect(mocks.recommendJobsForResume).toHaveBeenCalledTimes(1);
  });

  it('validates UUID params on GET /api/jobs/:id and PATCH /api/applications/:id/status', async () => {
    const badJobRes = await request(app).get('/api/jobs/not-a-uuid');
    expect(badJobRes.status).toBe(422);

    const recruiterToken = signAccessToken({
      sub: '22222222-2222-4222-8222-222222222222',
      email: 'recruiter@example.com',
      role: 'RECRUITER',
    });

    mocks.updateApplicationStatus.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      status: 'ACCEPTED',
    });

    const patchRes = await request(app)
      .patch('/api/applications/44444444-4444-4444-8444-444444444444/status')
      .set('Cookie', [`access_token=${recruiterToken}`])
      .send({ status: 'ACCEPTED' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.application.status).toBe('ACCEPTED');
  });

  it('supports social networking endpoints and enforces privacy-safe projections', async () => {
    expect('email' in PUBLIC_USER_FIELDS).toBe(false);
    expect('phone' in PUBLIC_USER_FIELDS).toBe(false);
    expect('passwordHash' in PUBLIC_USER_FIELDS).toBe(false);

    const token = signAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      email: 'student@example.com',
      role: 'STUDENT',
    });

    const unauthSearch = await request(app).get('/api/users/search?q=react');
    expect(unauthSearch.status).toBe(401);

    mocks.searchUsers.mockResolvedValue({
      users: [],
      total: 0,
      page: 1,
      limit: 20,
    });
    const searchRes = await request(app)
      .get('/api/users/search?q=react&page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);
    expect(searchRes.status).toBe(200);
    expect(mocks.searchUsers).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      { q: 'react', page: 1, limit: 10 }
    );

    const badConnect = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetUserId: 'not-a-uuid' });
    expect(badConnect.status).toBe(422);

    mocks.getFeed.mockResolvedValue({ posts: [], page: 1, limit: 20 });
    const feedRes = await request(app)
      .get('/api/posts/feed')
      .set('Authorization', `Bearer ${token}`);
    expect(feedRes.status).toBe(200);

    mocks.togglePostLike.mockResolvedValue({ liked: true, likeCount: 1 });
    const likeRes = await request(app)
      .post('/api/posts/55555555-5555-4555-8555-555555555555/like')
      .set('Authorization', `Bearer ${token}`);
    expect(likeRes.status).toBe(200);
    expect(likeRes.body.data).toEqual({ liked: true, likeCount: 1 });
  });
});

describe('Utilities', () => {
  it('hashes and verifies passwords and tokens', async () => {
    const hash = await hashPassword('SecretPass123!');
    expect(await verifyPassword('SecretPass123!', hash)).toBe(true);
    expect(await verifyPassword('WrongPass', hash)).toBe(false);
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).not.toBe(hashToken('def'));
  });

  it('signs and verifies access JWTs', () => {
    const token = signAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      email: 'user@example.com',
      role: 'RECRUITER',
    });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('11111111-1111-4111-8111-111111111111');
    expect(decoded.role).toBe('RECRUITER');
  });

  it('extracts text from .txt resume buffers', async () => {
    const text = await extractResumeText({
      originalname: 'cv.txt',
      mimetype: 'text/plain',
      buffer: Buffer.from('  Experienced   Node.js  Engineer \n TypeScript  '),
    } as Express.Multer.File);

    expect(text).toBe('Experienced Node.js Engineer TypeScript');
  });
});
