import axios from 'axios';

const tokenKey = 'rotasertao.token';
export const sessionToken = () => sessionStorage.getItem(tokenKey);
export const storeSession = (token) => sessionStorage.setItem(tokenKey, token);
export const clearSession = () => sessionStorage.removeItem(tokenKey);

if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem('rotasertao.user');
  } catch {
    /* Storage can be restricted by the browser. */
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api',
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token = sessionToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
