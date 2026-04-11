import api from './axios.js';

export const startNegotiation = (interestId) =>
  api.post('/negotiations', { interest_id: interestId });

export const getMyNegotiation = () => api.get('/negotiations/me');

export const makeDecision = (decision, negotiationId) =>
  api.patch('/negotiations/me/decision', { decision, negotiation_id: negotiationId });

export const finalizeNegotiationEarly = (negotiationId) =>
  api.post('/negotiations/me/finalize', { negotiation_id: negotiationId });
