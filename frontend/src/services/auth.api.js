import api from './api';

export const registerApi = (data) => api.post('/auth/register', data).then((r) => r.data);
export const verifyEmailApi = (data) => api.post('/auth/verify-email', data).then((r) => r.data);
export const resendVerificationApi = (email) =>
  api.post('/auth/resend-verification', { email }).then((r) => r.data);
export const loginApi = (data) => api.post('/auth/login', data).then((r) => r.data);
export const googleAuthApi = (credential) =>
  api.post('/auth/google', { credential }).then((r) => r.data);
export const logoutApi = () => api.post('/auth/logout').then((r) => r.data);
export const getMeApi = () => api.get('/auth/me').then((r) => r.data);
export const forgotPasswordApi = (email) =>
  api.post('/auth/forgot-password', { email }).then((r) => r.data);
export const resetPasswordApi = (data) =>
  api.post('/auth/reset-password', data).then((r) => r.data);
export const updateProfileApi = (data) => api.put('/users/me', data).then((r) => r.data);
export const changePasswordApi = (data) =>
  api.put('/users/change-password', data).then((r) => r.data);
export const uploadProfileImageApi = (formData) =>
  api
    .post('/users/profile-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);
