import axios from 'axios';

<<<<<<< HEAD
// Fallback logic: Env variable -> relative '/api' -> default localhost
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
=======
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
>>>>>>> 769a184 (base layer for backend & frontend)
});

export default api;