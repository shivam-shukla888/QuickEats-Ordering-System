import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

const accessKey = 'quickeats_token';
const refreshKey = 'quickeats_refresh_token';
const userKey = 'quickeats_user';
const changed = () => window.dispatchEvent(new Event('quickeats-session'));
export const refreshKeyValue = () => localStorage.getItem(refreshKey);

export function readSession() {
  const token = localStorage.getItem(accessKey);
  try {
    const user = JSON.parse(localStorage.getItem(userKey));
    // Scheduling hint only. The server verifies signature and permissions.
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp, sub, role } = JSON.parse(atob(payload));
    if (user?.id && sub === user.email && role === user.role && exp * 1000 > Date.now() + 15000) {
      return { token, user };
    }
  } catch { /* Empty or expired session */ }
  return { token: null, user: null };
}

export function saveSession(data) {
  const token = data.accessToken || data.token;
  if (!token || !data.refreshToken || !data.user?.id) throw new Error('Incomplete session');
  localStorage.setItem(userKey, JSON.stringify(data.user));
  localStorage.setItem(accessKey, token);
  localStorage.setItem(refreshKey, data.refreshToken);
  changed();
}

function clearSession() {
  for (const key of [accessKey, refreshKey, userKey, 'quickeats_cart', 'quickeats_cart_restaurant']) {
    localStorage.removeItem(key);
  }
  changed();
}

function revoke(refreshToken) {
  return axios.post(API_BASE_URL + '/api/auth/logout', { refreshToken }, { timeout: 10000 })
    .catch(() => console.warn('Server logout could not be confirmed.'));
}

export function logout() {
  const previous = refreshKeyValue();
  clearSession();
  if (previous) void revoke(previous);
}

let pending;
export function refreshSession() {
  const previous = refreshKeyValue();
  if (!previous) return Promise.reject(new Error('Sign in required'));
  if (pending?.previous === previous) return pending.promise;

  const run = async () => {
    if (previous !== refreshKeyValue()) return readSession();
    try {
      const { data } = await axios.post(API_BASE_URL + '/api/auth/refresh',
        { refreshToken: previous }, { timeout: 90000 });
      if (previous !== refreshKeyValue()) {
        void revoke(data.refreshToken);
        return readSession();
      }
      saveSession(data);
      return readSession();
    } catch (error) {
      if (previous === refreshKeyValue() && [400,401,403].includes(error.response?.status)) clearSession();
      throw error;
    }
  };
  const task = navigator.locks ? navigator.locks.request('quickeats-refresh', run) : run();
  const promise = task.finally(() => {
    if (pending?.promise === promise) pending = null;
  });
  pending = { previous, promise };
  return promise;
}
