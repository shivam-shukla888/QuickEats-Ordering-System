import { ensureReady } from './readiness';
import axios from 'axios';
import { API_BASE_URL, REST_URL } from '../config/apiConfig';

const api = axios.create({ baseURL: REST_URL, timeout: 90000 });
const refreshKey = 'quickeats_refresh_token';

export function saveSession(data) {
  const token = data?.accessToken || data?.token;
  if (data && (!token || !data.refreshToken || !data.user?.email)) {
    throw new Error('Incomplete sign-in response');
  }
  if (data) {
    localStorage.setItem('quickeats_token', token);
    localStorage.setItem('quickeats_user', JSON.stringify(data.user));
    localStorage.setItem(refreshKey, data.refreshToken);
  } else {
    for (const key of ['quickeats_token', 'quickeats_user', refreshKey]) localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event('sessionchange'));
}

let pending;
export function refreshSession() {
  const refreshToken = localStorage.getItem(refreshKey);
  if (!refreshToken) return Promise.resolve();
  if (pending?.key === refreshToken) return pending.promise;
  const rotate = async () => {
    if (refreshToken !== localStorage.getItem(refreshKey)) return;
    await ensureReady();
    if (refreshToken !== localStorage.getItem(refreshKey)) return;
    const { data } = await api.post('/api/auth/refresh', { refreshToken });
    // A slow response must never restore a logged-out account.
    if (refreshToken === localStorage.getItem(refreshKey)) saveSession(data);
    else if (data.refreshToken) api.post('/api/auth/logout', { refreshToken: data.refreshToken }).catch(() => {});
  };
  const task = navigator.locks ? navigator.locks.request('quickeats-refresh', rotate) : rotate();
  const promise = task.catch(error => {
    if ([400,401,403].includes(error.response?.status) && refreshToken === localStorage.getItem(refreshKey)) {
      saveSession(null);
    }
    throw error;
  }).finally(() => {
    if (pending?.key === refreshToken) pending = null;
  });
  pending = { key: refreshToken, promise };
  return promise;
}

api.interceptors.request.use(config => {
  const token = localStorage.getItem('quickeats_token');
  const account = localStorage.getItem('quickeats_user');
  if (config._account && config._account !== account) throw new axios.CanceledError('Session changed');
  if (token && !config.url.startsWith('/api/auth/')) config._account = account;
  if (token && !config.url.startsWith('/api/auth/')) config.headers.Authorization = 'Bearer ' + token;
  else delete config.headers.Authorization;
  return config;
});

api.interceptors.response.use(response => response, async error => {
  const request = error.config;
  const status = error.response?.status;
  if (!request || axios.isCancel(error)) throw error;
  if (request.method === 'get' && !request.retried && (!status || status >= 500)) {
    request.retried = true;
    await new Promise(resolve => setTimeout(resolve, 1600));
    return api({ ...request, baseURL: API_BASE_URL });
  }
  if (status === 401 && !request.refreshed && request.headers.Authorization && localStorage.getItem(refreshKey)) {
    request.refreshed = true;
    const account = localStorage.getItem('quickeats_user');
    if (request.headers.Authorization === 'Bearer ' + localStorage.getItem('quickeats_token')) await refreshSession();
    if (account && account === localStorage.getItem('quickeats_user')) return api(request);
  }
  error.customMessage = error.response?.data?.message || 'Could not reach QuickEats. Please try again shortly.';
  throw error;
});
export default api;
