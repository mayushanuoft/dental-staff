import api from './axios.js';

export const login = (email, password) =>
  api.post('/auth/tokens', { email, password });

export const requestPasswordReset = (email) =>
  api.post('/auth/resets', { email });

export const activateOrResetPassword = (resetToken, password, email) =>
  api.post(`/auth/resets/${resetToken}`, {
    password,
    ...(email ? { email } : {}),
  });

export const registerUser = (data) =>
  api.post('/users', data);

export const registerBusiness = (data) =>
  api.post('/businesses', data);
