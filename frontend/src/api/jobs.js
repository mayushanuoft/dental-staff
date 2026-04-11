import api from './axios.js';

export const listJobs = (params) => api.get('/jobs', { params });

export const getJob = (jobId, params) => api.get(`/jobs/${jobId}`, { params });

export const expressInterest = (jobId, interested) =>
  api.patch(`/jobs/${jobId}/interested`, { interested });

export const getJobInterests = (jobId, params) =>
  api.get(`/jobs/${jobId}/interests`, { params });

export const getCandidates = (jobId, params) =>
  api.get(`/jobs/${jobId}/candidates`, { params });

export const getCandidate = (jobId, userId) =>
  api.get(`/jobs/${jobId}/candidates/${userId}`);

export const inviteCandidate = (jobId, userId, interested) =>
  api.patch(`/jobs/${jobId}/candidates/${userId}/interested`, { interested });

export const reportNoShow = (jobId) =>
  api.patch(`/jobs/${jobId}/no-show`);
