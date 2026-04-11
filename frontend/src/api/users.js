import api from './axios.js';

export const getMyProfile = () => api.get('/users/me');

export const updateMyProfile = (data) => api.patch('/users/me', data);

export const toggleAvailability = (available) =>
  api.patch('/users/me/available', { available });

export const uploadAvatar = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.put('/users/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadResume = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.put('/users/me/resume', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getMyInvitations = (page = 1, limit = 10) =>
  api.get('/users/me/invitations', { params: { page, limit } });

export const getMyInterests = (page = 1, limit = 10) =>
  api.get('/users/me/interests', { params: { page, limit } });

export const getMyJobs = () => api.get('/users/me/jobs');

export const getAllUsers = (params) => api.get('/users', { params });

export const getUser = (userId) => api.get(`/users/${userId}`);

export const suspendUser = (userId, suspended) =>
  api.patch(`/users/${userId}/suspended`, { suspended });
