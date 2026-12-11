import api from './api';

export const getExpensesApi = (params) =>
  api.get('/expenses', { params }).then((r) => r.data);

export const getGroupExpensesApi = (groupId, params) =>
  api.get(`/expenses/group/${groupId}`, { params }).then((r) => r.data);

export const getMyExpensesApi = (params) =>
  api.get('/expenses/my', { params }).then((r) => r.data);

export const createExpenseApi = (payload) => {
  if (payload instanceof FormData) {
    return api
      .post('/expenses', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  }
  return api.post('/expenses', payload).then((r) => r.data);
};

export const updateExpenseApi = (expenseId, payload) => {
  if (payload instanceof FormData) {
    return api
      .put(`/expenses/${expenseId}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  }
  return api.put(`/expenses/${expenseId}`, payload).then((r) => r.data);
};

export const deleteExpenseApi = (expenseId) =>
  api.delete(`/expenses/${expenseId}`).then((r) => r.data);
