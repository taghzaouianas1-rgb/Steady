import { getToken } from './storage';
import { demoApi } from './demo/server';

const BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status; // 0 = no connection
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  if (process.env.EXPO_PUBLIC_DEMO === '1') return demoApi(path, { method, body });
  const token = await getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.");
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong.');
  return data;
}
