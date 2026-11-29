import type {
  Assessment,
  AttemptResult,
  Chapter,
  Course,
  CourseDocument,
  DocumentPage,
  LearningActivity,
  LearningPath,
  PracticeCheckResult,
  PracticeFollowUp,
  ProgressOverview,
  QuestionPublic,
  TokenResponse,
  TopicExplanation,
  TopicMastery,
  User,
} from '@/types/api';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000/api');
const TOKEN_KEY = 'samajhai-token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg =
      (data && typeof data.detail === 'string' && data.detail) ||
      `Request failed (${res.status})`;
    throw new ApiError(res.status, msg);
  }

  return data as T;
}

export const api = {
  health: async () => {
    const root = API_BASE.replace(/\/api\/?$/, '');
    const res = await fetch(`${root}/health`);
    return res.json() as Promise<{
      status: string;
      database: string;
      ai_provider: string;
      gemini_configured: boolean;
    }>;
  },

  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    academic_level?: string;
  }) => request<TokenResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  demoLogin: () => request<TokenResponse>('/auth/demo', { method: 'POST' }),

  me: () => request<User>('/users/me'),

  updateMe: (payload: Partial<User>) =>
    request<User>('/users/me', { method: 'PATCH', body: JSON.stringify(payload) }),

  listCourses: () => request<Course[]>('/courses'),

  createCourse: (payload: {
    title: string;
    code?: string;
    subject?: string;
    description?: string;
  }) => request<Course>('/courses', { method: 'POST', body: JSON.stringify(payload) }),

  loadSampleCourse: () => request<Course>('/courses/sample', { method: 'POST' }),

  updateCourse: (
    id: number,
    payload: Partial<{ title: string; code: string; subject: string; description: string }>
  ) => request<Course>(`/courses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  deleteCourse: (id: number) => request<void>(`/courses/${id}`, { method: 'DELETE' }),

  listCourseDocuments: (courseId: number) =>
    request<CourseDocument[]>(`/courses/${courseId}/documents`),

  uploadDocument: (courseId: number, file: File) => {
    const form = new FormData();
    form.append('course_id', String(courseId));
    form.append('file', file);
    return request<CourseDocument>('/documents/upload', { method: 'POST', body: form });
  },

  retryDocument: (docId: number) =>
    request<CourseDocument>(`/documents/${docId}/retry`, { method: 'POST' }),

  getDocumentPages: (docId: number) =>
    request<DocumentPage[]>(`/documents/${docId}/pages`),

  getCourseTopics: (courseId: number) => request<Chapter[]>(`/courses/${courseId}/topics`),

  listCourseAssessments: (courseId: number) =>
    request<Assessment[]>(`/courses/${courseId}/assessments`),

  generateAssessment: (payload: {
    course_id: number;
    title?: string;
    assessment_type?: 'diagnostic' | 'retest' | 'targeted';
    difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
    topic_ids?: number[];
    question_count?: number;
  }) =>
    request<Assessment>('/assessments/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAssessment: (id: number) => request<Assessment>(`/assessments/${id}`),

  submitAssessment: (
    assessmentId: number,
    answers: { question_id: number; submitted_answer: string; confidence_level: number }[]
  ) =>
    request<AttemptResult>(`/assessments/${assessmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  listAllMastery: () => request<TopicMastery[]>('/mastery'),

  listCourseMastery: (courseId: number) =>
    request<TopicMastery[]>(`/courses/${courseId}/mastery`),

  listLearningPaths: () => request<LearningPath[]>('/learning-paths'),

  getCourseLearningPath: (courseId: number) =>
    request<LearningPath>(`/courses/${courseId}/learning-path`),

  toggleActivity: (activityId: number, isCompleted: boolean) =>
    request<LearningActivity>(`/learning-paths/activities/${activityId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: isCompleted }),
    }),

  explainTopic: (topicId: number) =>
    request<TopicExplanation>(`/practice/topics/${topicId}/explain`),

  askFollowUp: (topicId: number, question: string, includeUrdu: boolean) =>
    request<PracticeFollowUp>(`/practice/topics/${topicId}/followup`, {
      method: 'POST',
      body: JSON.stringify({ question, include_urdu: includeUrdu }),
    }),

  getTopicPracticeQuestions: (topicId: number) =>
    request<QuestionPublic[]>(`/practice/topics/${topicId}/questions`),

  checkPracticeAnswer: (questionId: number, submittedAnswer: string) =>
    request<PracticeCheckResult>('/practice/check', {
      method: 'POST',
      body: JSON.stringify({ question_id: questionId, submitted_answer: submittedAnswer }),
    }),

  getProgressOverview: () => request<ProgressOverview>('/progress/overview'),
};
