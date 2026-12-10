import api from '../api';

const base = (cohortId) => `/cohorts/${cohortId}/projects`;

export const getProjects = (cohortId, config) => api.get(base(cohortId), config);
export const createProject = (cohortId, body) => api.post(base(cohortId), body);
export const updateProject = (cohortId, id, body) => api.patch(`${base(cohortId)}/${id}`, body);
export const deleteProject = (cohortId, id) => api.delete(`${base(cohortId)}/${id}`);

export const getPodPeople = (cohortId, editing) =>
  api.get(`${base(cohortId)}/people`, { params: editing ? { editing } : {} });

export const updatePodPermissions = (cohortId, id, body) =>
  api.patch(`${base(cohortId)}/${id}/permissions`, body);