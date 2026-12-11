import api from './api';

export const getSettlementsApi = (params) =>
  api.get('/settlements', { params }).then((r) => r.data);

export const getGroupSettlementsApi = (groupId, params) =>
  api.get(`/settlements/group/${groupId}`, { params }).then((r) => r.data);

export const createSettlementApi = (data) =>
  api.post('/settlements', data).then((r) => r.data);

export const reverseSettlementApi = (settlementId, reason) =>
  api.post(`/settlements/${settlementId}/reverse`, { reason }).then((r) => r.data);
