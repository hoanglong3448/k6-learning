import http from 'k6/http';
import { login, authHeaders, BASE_URL } from '../lib/auth.js';

console.log('1. init');

export const options = { vus: 2, iterations: 4 };

export function setup() {
  console.log('2. setup - runs once');
  const token = login('default', '12345678');
  return { token }; // passed to default() and teardown()
}

export default function (data) {
  console.log('3. default - every iteration');
  http.get(`${BASE_URL}/api/ratings`, authHeaders(data.token));
}

export function teardown(data) {
  console.log('4. teardown - runs once');
}
