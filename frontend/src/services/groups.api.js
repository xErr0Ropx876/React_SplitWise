import api from './api';

export const getGroupsApi = (includeArchived = false) =>
  api.get('/groups', { params: { includeArchived } }).then((r) => r.data);

export const createGroupApi = (data) => api.post('/groups', data).then((r) => r.data);

export const getGroupDetailsApi = (groupId) =>
  api.get(`/groups/${groupId}`).then((r) => r.data);

export const updateGroupApi = (groupId, data) =>
  api.put(`/groups/${groupId}`, data).then((r) => r.data);

export const archiveGroupApi = (groupId) =>
  api.delete(`/groups/${groupId}`).then((r) => r.data);

export const addGroupMemberApi = (groupId, data) =>
  api.post(`/groups/${groupId}/members`, data).then((r) => r.data);

export const removeGroupMemberApi = (groupId, userId) =>
  api.delete(`/groups/${groupId}/members/${userId}`).then((r) => r.data);

export const updateMemberRoleApi = (groupId, userId, role) =>
  api.patch(`/groups/${groupId}/members/${userId}/role`, { role }).then((r) => r.data);

export const getGroupBalancesApi = (groupId) =>
  api.get(`/groups/${groupId}/balances`).then((r) => r.data);

export const getGroupActivityApi = (groupId, params) =>
  api.get(`/groups/${groupId}/activity`, { params }).then((r) => r.data);

export const createInvitationApi = (data) =>
  api.post('/invitations', data).then((r) => r.data);

export const getMyInvitationsApi = () => api.get('/invitations/my').then((r) => r.data);

export const acceptInvitationApi = (token) =>
  api.post(`/invitations/${token}/accept`).then((r) => r.data);

export const rejectInvitationApi = (token) =>
  api.post(`/invitations/${token}/reject`).then((r) => r.data);
