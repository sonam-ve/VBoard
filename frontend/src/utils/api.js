import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const get    = (url, params) => api.get(url, { params }).then(r => r.data);
export const post   = (url, data)   => api.post(url, data).then(r => r.data);
export const put    = (url, data)   => api.put(url, data).then(r => r.data);
export const del    = (url)         => api.delete(url).then(r => r.data);

export default api;
