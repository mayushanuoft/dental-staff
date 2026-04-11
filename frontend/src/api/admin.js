import api from './axios.js';

export const updateResetCooldown = (value) =>
  api.patch('/system/reset-cooldown', { reset_cooldown: value * 60 });

export const updateNegotiationWindow = (value) =>
  api.patch('/system/negotiation-window', { negotiation_window: value * 60 });

export const updateJobStartWindow = (value) =>
  api.patch('/system/job-start-window', { job_start_window: value / 60 });

export const updateAvailabilityTimeout = (value) =>
  api.patch('/system/availability-timeout', { availability_timeout: value * 60 * 60 });
