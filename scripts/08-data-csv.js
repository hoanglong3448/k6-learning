import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
// Option 1: import papaparse straight from the URL
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';
// Option 2: download index.js next to the script and import it locally
// import papaparse from './papaparse.js';

const users = new SharedArray('users-csv', function () {
  return papaparse.parse(open('../data/users.csv'), { header: true, skipEmptyLines: true }).data;
});

export const options = { vus: 2, iterations: 4 };

export default function () {
  // console.log on an object prints nothing useful, so turn each row into a string first
  for (const row of users) {
    console.log(JSON.stringify(row));
  }

  // Math.floor rounds down, so the index is always 0 .. length-1
  const user = users[Math.floor(Math.random() * users.length)];
  console.log(`Logging in as ${user.username} (typeof password: ${typeof user.password})`);

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify(user),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
}
