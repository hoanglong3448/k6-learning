import http from 'k6/http';
import { BASE_URL, login, authHeaders } from '../lib/auth.js';

export default function () {
  const token = login('default', '12345678');
  const res = http.get(`${BASE_URL}/api/tools`, authHeaders(token));
  console.log(res.body);
}
