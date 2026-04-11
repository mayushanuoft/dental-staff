import api from './axios.js';

export const createQualification = (data) =>
  api.post('/qualifications', data);

export const getQualification = (qualificationId) =>
  api.get(`/qualifications/${qualificationId}`);

export const uploadQualificationDocument = (qualificationId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.put(`/qualifications/${qualificationId}/document`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const listQualifications = (params) =>
  api.get('/qualifications', { params });

export const listMyQualifications = () =>
  api.get('/qualifications/me');

export const reviewQualification = (qualificationId, data) =>
  api.patch(`/qualifications/${qualificationId}`, data);
