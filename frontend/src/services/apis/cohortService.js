import api from '../api';

export const getCohorts = (params, config) => api.get('/cohorts', { params, ...config });
export const getMyCohorts = (config) => api.get('/cohorts/mine', config);
export const getCohort = (id, config) => api.get(`/cohorts/${id}`, config);
export const createCohort = (body) => api.post('/cohorts', body);
export const updateCohort = (id, body) => api.patch(`/cohorts/${id}`, body);
export const deleteCohort = (id) => api.delete(`/cohorts/${id}`);
export const addCohortMembers = (id, userIds, role) =>
  api.post(`/cohorts/${id}/members`, { userIds, role });
export const removeCohortMember = (id, userId) => api.delete(`/cohorts/${id}/members/${userId}`);

export const updateCohortMember = (id, userId, body) => api.patch(`/cohorts/${id}/members/${userId}`, body);

// import hashes passwords, so allow more time than the default 10s
export const importCohortStudents = (id, rows) =>
  api.post(`/cohorts/${id}/import`, { rows }, { timeout: 60000 });

export const copyCohortMembers = (id, body) =>
  api.post(`/cohorts/${id}/copy-members`, body, { timeout: 30000 });