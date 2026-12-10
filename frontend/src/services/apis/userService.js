import api from '../api';

// GET /users?q=&role=&status=&page=&limit=&sortBy=&order=
export const getUsers = (params, config) => api.get('/users', { params, ...config });

// GET /users/search?q=   (small list for the global search popup)
// config.role (optional) narrows the search to one role
export const searchUsers = (q, config = {}) => {
  const { role, ...rest } = config;
  return api.get('/users/search', { params: { q, role }, ...rest });
};

// POST /auth/register   (admin / superadmin creates an account)
export const createUser = (body) => api.post('/auth/register', body);