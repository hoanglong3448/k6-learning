import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

const users = new SharedArray('users-csv', function () {
  return papaparse.parse(open('../data/users.csv'), { header: true, skipEmptyLines: true }).data;
});

export const options = { vus: 2, iterations: 4 };

export default function () {
  const user = users[Math.floor(Math.random() * users.length)];
  console.log(`Logging in as ${user.username}`);

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify(user),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
}
