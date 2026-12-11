import api from './api';

export const getDashboardAnalyticsApi = () =>
  api.get('/analytics/dashboard').then((r) => r.data);

export const getPersonalAnalyticsApi = (params) =>
  api.get('/analytics/personal', { params }).then((r) => r.data);

export const getGroupAnalyticsApi = (groupId, params) =>
  api.get(`/analytics/group/${groupId}`, { params }).then((r) => r.data);

export const getNotificationsApi = (params) =>
  api.get('/notifications', { params }).then((r) => r.data);

export const markNotificationReadApi = (id) =>
  api.patch(`/notifications/${id}/read`).then((r) => r.data);

export const markAllNotificationsReadApi = () =>
  api.patch('/notifications/read-all').then((r) => r.data);
