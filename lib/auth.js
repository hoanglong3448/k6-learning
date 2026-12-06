import http from 'k6/http';
import { check } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export function login(username, password) {
  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username, password }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
  return res.json('token');
}

export function authHeaders(token) {
  return { headers: { Authorization: `Token ${token}` } };
}
