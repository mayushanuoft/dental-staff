import api from './axios.js';

export const listPositionTypes = (params) =>
  api.get('/position-types', { params });

export const createPositionType = (data) =>
  api.post('/position-types', data);

export const updatePositionType = (positionTypeId, data) =>
  api.patch(`/position-types/${positionTypeId}`, data);

export const deletePositionType = (positionTypeId) =>
  api.delete(`/position-types/${positionTypeId}`);
