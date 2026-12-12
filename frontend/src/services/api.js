import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(new Error('Unable to connect to WorkMark API. Please ensure backend is running.'));
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (
        !window.location.pathname.includes('/login') && 
        !window.location.pathname.includes('/register') &&
        window.location.pathname !== '/'
      ) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Auth Service
export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((res) => res.data),
  register: (userData) =>
    api.post('/auth/register', userData).then((res) => res.data),
  getOAuthProviders: () =>
    api.get('/auth/providers').then((res) => res.data),
  googleAuth: (token, role) =>
    api.post('/auth/google', { token, role }).then((res) => res.data),
  getLinkedInUrl: (role, redirectUri) =>
    api.get('/auth/linkedin/url', { params: { role, redirectUri } }).then((res) => res.data),
  linkedinAuth: (code, state, redirectUri) =>
    api.post('/auth/linkedin', { code, state, redirectUri }).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
  updateProfile: (profile, onboardingCompleted) =>
    api.put('/auth/profile', { profile, onboardingCompleted }).then((res) => res.data),
};

// Chat Assistant Service
export const chatService = {
  sendMessage: (message, history = []) =>
    api.post('/chat', { message, history }).then((res) => res.data),
};

// Task Service
export const taskService = {
  getTasks: (params) =>
    api.get('/tasks', { params }).then((res) => res.data),
  getTask: (id) => api.get(`/tasks/${id}`).then((res) => res.data),
  createTask: (taskData) =>
    api.post('/tasks', taskData).then((res) => res.data),
  updateTask: (id, taskData) =>
    api.put(`/tasks/${id}`, taskData).then((res) => res.data),
  deleteTask: (id) => api.delete(`/tasks/${id}`).then((res) => res.data),
  getMyTasks: () =>
    api.get('/tasks/evaluator/my-tasks').then((res) => res.data),
};

// Submission Service
export const submissionService = {
  createSubmission: (submissionData) => {
    // If formData is passed (for file upload)
    if (submissionData instanceof FormData) {
      return api.post('/submissions', submissionData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then((res) => res.data);
    }
    return api.post('/submissions', submissionData).then((res) => res.data);
  },
  getMySubmissions: () =>
    api.get('/submissions/my-submissions').then((res) => res.data),
  getSubmission: (id) =>
    api.get(`/submissions/${id}`).then((res) => res.data),
  getTaskSubmissions: (taskId) =>
    api.get(`/submissions/task/${taskId}`).then((res) => res.data),
  retryEvaluation: (id) =>
    api.post(`/submissions/${id}/retry-evaluation`).then((res) => res.data),
  getPublicVerification: (id) =>
    api.get(`/submissions/verify/${id}`).then((res) => res.data),
};

// Recruiter Service
export const recruiterService = {
  searchStudents: (params) =>
    api.get('/recruiter/search', { params }).then((res) => res.data),
  getStudentProfile: (studentId) =>
    api.get(`/recruiter/student/${studentId}`).then((res) => res.data),
  getVerificationReport: (verificationId) =>
    api.get(`/recruiter/verification/${verificationId}`).then((res) => res.data),
  getStudentSummary: (studentId) =>
    api.get(`/recruiter/student/${studentId}/summary`).then((res) => res.data),
};

// Admin Service
export const adminService = {
  getUsers: (params) =>
    api.get('/admin/users', { params }).then((res) => res.data),
  getSubmissions: (params) =>
    api.get('/admin/submissions', { params }).then((res) => res.data),
  deleteUser: (userId) =>
    api.delete(`/users/${userId}`).then((res) => res.data),
  getAIProviderStatus: () =>
    api.get('/admin/ai-provider-status').then((res) => res.data),
};

// Scheduling Service (Phase 9)
export const schedulingService = {
  createSlots: (payload) =>
    api.post('/scheduling/slots', payload).then((res) => res.data),
  getMySlots: (params) =>
    api.get('/scheduling/slots', { params }).then((res) => res.data),
  cancelSlot: (slotId) =>
    api.delete(`/scheduling/slots/${slotId}`).then((res) => res.data),
  createInterviewRequest: (payload) =>
    api.post('/scheduling/interviews', payload).then((res) => res.data),
  getInterviews: (params) =>
    api.get('/scheduling/interviews', { params }).then((res) => res.data),
  getAvailableSlotsForInterview: (interviewId) =>
    api.get(`/scheduling/interviews/${interviewId}/slots`).then((res) => res.data),
  bookInterviewSlot: (interviewId, slotId) =>
    api.post(`/scheduling/interviews/${interviewId}/book`, { slotId }).then((res) => res.data),
  updateInterviewStatus: (interviewId, status) =>
    api.put(`/scheduling/interviews/${interviewId}/status`, { status }).then((res) => res.data),
};

// Assessment Invite Service (Phase 9)
export const inviteService = {
  createInvite: (payload) =>
    api.post('/invites', payload).then((res) => res.data),
  listInvites: (params) =>
    api.get('/invites', { params }).then((res) => res.data),
  getMyInvites: () =>
    api.get('/invites/my').then((res) => res.data),
  launchMyInvite: (inviteId) =>
    api.post(`/invites/${inviteId}/launch`).then((res) => res.data),
  sendInviteReminder: (inviteId) =>
    api.post(`/invites/${inviteId}/remind`).then((res) => res.data),
  acceptInvite: (token) =>
    api.get(`/invites/accept/${encodeURIComponent(token)}`).then((res) => res.data),
  markInviteStarted: (token) =>
    api.post(`/invites/accept/${encodeURIComponent(token)}/start`).then((res) => res.data),
};

// Multi-Platform Connected Profiles & Category Scoring (Phase 8)
export const profileService = {
  getMyProfiles: () => api.get('/profiles/me').then((res) => res.data),
  connectProfile: (platform, handleOrUrl) =>
    api.put(`/profiles/me/${encodeURIComponent(platform)}`, { handleOrUrl }).then((res) => res.data),
  refreshProfile: (platform) =>
    api.post(`/profiles/me/${encodeURIComponent(platform)}/refresh`).then((res) => res.data),
  refreshAllProfiles: () =>
    api.post('/profiles/me/refresh-all').then((res) => res.data),
  disconnectProfile: (platform) =>
    api.delete(`/profiles/me/${encodeURIComponent(platform)}`).then((res) => res.data),
  getStudentProfiles: (studentId) =>
    api.get(`/profiles/student/${encodeURIComponent(studentId)}`).then((res) => res.data),
};

export default api;
