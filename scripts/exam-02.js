// Final exam 02
// The course target https://test-api.k6.io has been shut down (it now redirects to QuickPizza),
// so this script runs the same flows against QuickPizza:
//   test-api.k6.io                      -> quickpizza.grafana.com
//   POST /user/register/                -> POST /api/users
//   POST /auth/token/login/             -> POST /api/users/token/login
//   POST /my/crocodiles/ (new record)   -> POST /api/ratings
//   logout                              -> POST /api/users/token/logout
//
// Part A: 5 concurrent users register a new account, 5 iterations in total.
// Part B: 10 concurrent users log in, create a new record, then log out,
//         at a fixed rate of 5 iterations per second for 30 seconds.
import http from 'k6/http';
import { check, group } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const PASSWORD = 'Exam02-Passw0rd';
const RUN_ID = Date.now().toString(36); // keeps usernames unique between runs

export const options = {
  // QuickPizza runs several servers behind an AWS load balancer, each with its own user
  // store. The AWSALB cookie pins a VU to one server, but k6 clears cookies after every
  // iteration by default, so the next iteration could land on a server that does not
  // know the account (401). Keep cookies so each VU stays on its own server.
  noCookiesReset: true,
  scenarios: {
    register_users: {
      executor: 'shared-iterations',
      exec: 'registerUser',
      vus: 5,
      iterations: 5, // 5 iterations in total, shared by the 5 VUs
    },
    login_create_logout: {
      executor: 'constant-arrival-rate',
      exec: 'loginCreateLogout',
      rate: 5, // 5 iterations...
      timeUnit: '1s', // ...per second
      duration: '30s',
      preAllocatedVUs: 10, // 10 concurrent users
      maxVUs: 10,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{scenario:register_users}': ['p(95)<1500'],
    'http_req_duration{scenario:login_create_logout}': ['p(95)<1500'],
    // Exactly 5 registrations in part A, about 150 iterations (5/s x 30s) in part B
    'iterations{scenario:register_users}': ['count==5'],
    'dropped_iterations': ['count<5'],
  },
};

function register(username) {
  const res = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username, password: PASSWORD }),
    { headers: JSON_HEADERS, tags: { name: 'POST /api/users' } },
  );
  check(res, { 'register 2xx': (r) => r.status >= 200 && r.status < 300 });
  return res;
}

// Part B account: each VU registers its own account once, on its first iteration.
// Why not in setup(): an account made in setup() exists only on the setup VU's server
// (see noCookiesReset above), so other VUs got 401 on login. Registering inside the VU
// keeps the account on the same server the VU logs in to.
let myUsername = null; // VU-local: every VU has its own copy

function ensureAccount() {
  if (myUsername) return true;
  const username = `exam02_${RUN_ID}_vu${exec.vu.idInTest}`;
  let ok = false;
  group('B0_Create_Account_Once', () => {
    ok = register(username).status === 201;
  });
  if (ok) myUsername = username;
  return ok;
}

// Part A
export function registerUser() {
  group('A_Register', () => {
    const username = `exam02_${RUN_ID}_new${exec.scenario.iterationInTest + 1}`;
    register(username);
  });
}

// Part B
export function loginCreateLogout() {
  if (!ensureAccount()) return;
  const username = myUsername;
  let token;

  group('B1_Login', () => {
    const res = http.post(
      `${BASE_URL}/api/users/token/login`,
      JSON.stringify({ username, password: PASSWORD }),
      { headers: JSON_HEADERS, tags: { name: 'POST /api/users/token/login' } },
    );
    token = res.status === 200 ? res.json('token') : null; // correlation: reuse the token below
    if (res.status !== 200) console.warn(`login failed for ${username}: ${res.status} ${res.body}`);
    check(res, {
      'login 200': (r) => r.status === 200,
      'got token': () => !!token,
    });
  });
  if (!token) return;

  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };

  group('B2_Create_Record', () => {
    const stars = Math.floor(Math.random() * 5) + 1;
    const res = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: 1, stars }),
      { ...auth, tags: { name: 'POST /api/ratings' } },
    );
    check(res, {
      'record created': (r) => r.status === 200 || r.status === 201,
      'record has id': (r) => !!r.json('id'),
    });
  });

  group('B3_Logout', () => {
    const res = http.post(`${BASE_URL}/api/users/token/logout`, null, {
      ...auth,
      tags: { name: 'POST /api/users/token/logout' },
    });
    check(res, { 'logout 200': (r) => r.status === 200 });
  });
}
