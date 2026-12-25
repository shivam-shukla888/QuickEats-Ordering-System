import axiosInstance from './axiosInstance';

export const loginUser = async (credentials) => {
  const response = await axiosInstance.post('/api/auth/login', credentials, { timeout: 90000 });
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await axiosInstance.post('/api/auth/register', userData, { timeout: 90000 });
  return response.data;
};

let lastWarmup = 0;
export function warmAuthServer() {
  if (Date.now() - lastWarmup < 60000) return;
  lastWarmup = Date.now();
  void axiosInstance.get('/api/health', { timeout: 15000 }).catch(() => {});
}
