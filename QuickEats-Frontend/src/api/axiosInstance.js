import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';
import { readSession, refreshKeyValue, refreshSession } from './session';

const api = axios.create({ baseURL: API_BASE_URL, timeout: 90000 });

api.interceptors.request.use(async config => {
  if (config.url.startsWith('/api/auth/')) return config;
  let session = readSession();
  const isPublic = config.method === 'get' && /^\/api\/(restaurants|search|health)(\/|\?|$)/.test(config.url);
  if (!session.token && refreshKeyValue() && !isPublic) session = await refreshSession();
  if (config._account && session.user?.id !== config._account) throw new axios.CanceledError('Session changed');
  if (session.token) {
    config._account = session.user.id;
    config.headers.Authorization = 'Bearer ' + session.token;
  }
  return config;
});

api.interceptors.response.use(response => response, async error => {
  const config = error.config;
  const status = error.response?.status;
  if (axios.isCancel(error)) throw error;
  if (status === 401 && config?._account && !config._retry && refreshKeyValue()) {
    config._retry = true;
    const current = readSession();
    if (!current.token || config.headers.Authorization === 'Bearer ' + current.token) {
      await refreshSession();
    }
    return api(config);
  }
  // Never repeat a login, order, payment or other write after an ambiguous failure.
  if (config?.method === 'get' && !config._retryColdStart && status === 503) {
    config._retryColdStart = true;
    await new Promise(resolve => setTimeout(resolve, 1200));
    return api(config);
  }
  error.customMessage = status === 401 && config?.url === '/api/auth/login'
    ? 'Incorrect email or password.'
    : error.response?.data?.message || (status === 503 || !status
      ? 'The server is unavailable. Please try again shortly.'
      : error.message);
  throw error;
});

export default api;
