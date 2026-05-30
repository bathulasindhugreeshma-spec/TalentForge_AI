import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = {
  exchangeSession: (sessionId) => 
    api.post('/auth/session', null, { headers: { 'X-Session-ID': sessionId } }),
  
  getMe: () => api.get('/auth/me'),
  
  logout: () => api.post('/auth/logout'),
};

export const jobsAPI = {
  getAll: () => api.get('/jobs'),
  getOne: (jobId) => api.get(`/jobs/${jobId}`),
  create: (data) => api.post('/jobs', data),
  update: (jobId, data) => api.put(`/jobs/${jobId}`, data),
  delete: (jobId) => api.delete(`/jobs/${jobId}`),
};

export const candidatesAPI = {
  getAll: (status = null) => api.get('/candidates', { params: status ? { status } : {} }),
  getOne: (candidateId) => api.get(`/candidates/${candidateId}`),
  updateStatus: (candidateId, status) => 
    api.put(`/candidates/${candidateId}/status`, null, { params: { status } }),
  delete: (candidateId) => api.delete(`/candidates/${candidateId}`),
};

export const resumesAPI = {
  upload: (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    return api.post('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const aiAPI = {
  analyzeComplete: (candidateId, jobId) =>
    api.post('/ai/analyze-candidate', null, { params: { candidate_id: candidateId, job_id: jobId } }),
  
  scoreResume: (candidateId, jobId) => 
    api.post('/ai/score-resume', null, { params: { candidate_id: candidateId, job_id: jobId } }),
  
  getResumeScore: (candidateId, jobId) => 
    api.get(`/ai/resume-score/${candidateId}/${jobId}`),
  
  generateQuestions: (candidateId, jobId) => 
    api.post('/ai/interview-questions', null, { params: { candidate_id: candidateId, job_id: jobId } }),
  
  getQuestions: (candidateId, jobId) => 
    api.get(`/ai/interview-questions/${candidateId}/${jobId}`),
  
  generateSalary: (candidateId, jobId) => 
    api.post('/ai/salary-recommendation', null, { params: { candidate_id: candidateId, job_id: jobId } }),
  
  getSalary: (candidateId, jobId) => 
    api.get(`/ai/salary-recommendation/${candidateId}/${jobId}`),
};

export const interviewsAPI = {
  getAll: () => api.get('/interviews'),
  generateInvitation: (candidateId, jobId) => 
    api.post('/interviews/generate-invitation', null, { params: { candidate_id: candidateId, job_id: jobId } }),
  markSent: (interviewId) => api.post(`/interviews/${interviewId}/mark-sent`),
};

export const communicationsAPI = {
  getForCandidate: (candidateId) => api.get(`/communications/${candidateId}`),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
};

export default api;