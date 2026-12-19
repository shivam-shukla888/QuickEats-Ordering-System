import axios from 'axios';
import { REST_URL } from '../config/apiConfig';

// Probe a read-only endpoint before submitting credentials to a sleeping host.
// A timed-out registration, payment or order must never be submitted twice.
let readyUntil = 0;
let pending;
export function ensureReady() {
  if (Date.now() < readyUntil) return Promise.resolve();
  if (!pending) pending = probe().finally(() => { pending = null; });
  return pending;
}

async function probe() {
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    try {
      const { data } = await axios.get(REST_URL + '/api/health', { timeout: 15000 });
      if (data?.status === 'UP') {
        readyUntil = Date.now() + 30000;
        return;
      }
    } catch {
      if (!navigator.onLine) break;
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error('Server unavailable');
}
