import api from '../api';

// public pod form: no login needed
const url = (cohortId, token) => `/public/pod-form/${cohortId}/${token}`;

export const getPodForm = (cohortId, token) => api.get(url(cohortId, token));
export const submitPodForm = (cohortId, token, body) => api.post(url(cohortId, token), body);