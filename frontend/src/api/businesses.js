import api from './axios.js';

export const getMyBusiness = () => api.get('/businesses/me');

export const updateMyBusiness = (data) => api.patch('/businesses/me', data);

export const uploadBusinessAvatar = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.put('/businesses/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const createJob = (data) => api.post('/businesses/me/jobs', data);

export const getMyJobs = (params) =>
  api.get('/businesses/me/jobs', { params });

export const editJob = (jobId, data) =>
  api.patch(`/businesses/me/jobs/${jobId}`, data);

export const deleteJob = (jobId) =>
  api.delete(`/businesses/me/jobs/${jobId}`);

export const listBusinesses = (params) =>
  api.get('/businesses', { params });

export const getBusiness = (businessId) =>
  api.get(`/businesses/${businessId}`);

export const verifyBusiness = (businessId, verified) =>
  api.patch(`/businesses/${businessId}/verified`, { verified });
