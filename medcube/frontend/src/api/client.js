import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('mc_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Remove default Content-Type for FormData requests
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

// Handle 401 - redirect to login only when an authenticated session expired.
// A login failure (no token yet) must NOT redirect — let the caller show an error.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const hadToken = !!sessionStorage.getItem('mc_token');
      sessionStorage.removeItem('mc_token');
      sessionStorage.removeItem('mc_user');
      // Only force a redirect if the user was previously authenticated.
      if (hadToken && !window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
