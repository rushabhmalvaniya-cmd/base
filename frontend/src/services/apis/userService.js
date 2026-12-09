import api from '../api';

// GET /users?q=&role=&status=&page=&limit=&sortBy=&order=
export const getUsers = (params, config) => api.get('/users', { params, ...config });

// GET /users/search?q=   (small list for the global search popup)
export const searchUsers = (q, config) => api.get('/users/search', { params: { q }, ...config });