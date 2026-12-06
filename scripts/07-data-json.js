import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

// SharedArray: file is loaded ONCE and shared by all VUs (saves memory)
const users = new SharedArray('users', function () {
  return JSON.parse(open('../data/users.json'));
});

export const options = { vus: 3, iterations: 6 };

export default function () {
  const user = users[Math.floor(Math.random() * users.length)];

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify({ username: user.username, password: user.password }),
    { headers: { 'Content-Type': 'application/json' } },
  );

  check(res, { 'login 200': (r) => r.status === 200 });
}
