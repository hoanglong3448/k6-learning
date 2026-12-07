// Final exam 01 - nopCommerce running locally (see nopcommerce/README.md)
//
// Part A: 5 concurrent users register a new account.
//         Ramp up to 5 users in 10s, keep loading for 1 minute, ramp down in 10s.
// Part B: 10 concurrent users log in, browse products, and some of them (random,
//         different each time) add products to the shopping cart.
//         Each user runs exactly 5 iterations.
//
// Run:  k6 run -e BASE_URL=http://localhost:5000 scripts/exam-01.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
const PASSWORD = 'Exam01-Passw0rd';
const RUN_ID = Date.now().toString(36); // keeps emails unique between runs
const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' };

// Categories with simple products in the nopCommerce sample data
const CATEGORIES = ['/notebooks', '/cell-phones', '/books', '/jewelry', '/digital-downloads'];

export const options = {
  scenarios: {
    register_users: {
      executor: 'ramping-vus',
      exec: 'registerUser',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 5 }, // ramp up to 5 users in 10s
        { duration: '1m', target: 5 }, // keep 5 users for 1 minute
        { duration: '10s', target: 0 }, // ramp down in 10s
      ],
      gracefulRampDown: '10s',
    },
    shopping_users: {
      executor: 'per-vu-iterations',
      exec: 'loginBrowseAddToCart',
      vus: 10, // 10 concurrent users
      iterations: 5, // each user runs exactly 5 iterations
      maxDuration: '5m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{group:::A_Register}': ['p(95)<3000'],
    'http_req_duration{group:::B1_Login}': ['p(95)<3000'],
    'http_req_duration{group:::B2_Browse}': ['p(95)<3000'],
    'iterations{scenario:shopping_users}': ['count==50'], // 10 users x 5 iterations
  },
};

// Correlation: read the anti-forgery token from the HTML form (same way as lesson 21)
function verificationToken(res) {
  return res.html().find('input[name=__RequestVerificationToken]').first().attr('value') || '';
}

function register(email) {
  const page = http.get(`${BASE_URL}/register`, { tags: { name: 'GET /register' } });
  check(page, { 'register page 200': (r) => r.status === 200 });

  const res = http.post(
    `${BASE_URL}/register`,
    {
      Gender: Math.random() < 0.5 ? 'M' : 'F',
      FirstName: 'Exam',
      LastName: `User${exec.vu.idInTest}`,
      Email: email,
      Company: '',
      Newsletter: 'false',
      Password: PASSWORD,
      ConfirmPassword: PASSWORD,
      __RequestVerificationToken: verificationToken(page),
    },
    { headers: FORM, tags: { name: 'POST /register' } },
  );
  // nopCommerce redirects to /registerresult/1 when the account is created
  const ok = check(res, {
    'registered (registerresult page)': (r) => r.status === 200 && r.url.includes('registerresult'),
  });
  return ok;
}

// ---------- Part A ----------
export function registerUser() {
  group('A_Register', () => {
    const email = `exam01_${RUN_ID}_a${exec.vu.idInTest}_${exec.vu.iterationInScenario}@example.com`;
    register(email);
  });
  sleep(1); // think time
}

// ---------- Part B ----------
let myEmail = null; // VU-local: each shopping user has its own account

function ensureAccount() {
  if (myEmail) return true;
  const email = `exam01_${RUN_ID}_b${exec.vu.idInTest}@example.com`;
  let ok = false;
  group('B0_Create_Account_Once', () => {
    ok = register(email);
  });
  http.cookieJar().clear(BASE_URL); // registration logs the user in; start clean
  if (ok) myEmail = email;
  return ok;
}

export function loginBrowseAddToCart() {
  if (!ensureAccount()) return;

  let loggedIn = false;
  group('B1_Login', () => {
    const page = http.get(`${BASE_URL}/login?returnUrl=%2F`, { tags: { name: 'GET /login' } });
    const res = http.post(
      `${BASE_URL}/login?returnUrl=%2F`,
      {
        Email: myEmail,
        Password: PASSWORD,
        RememberMe: 'false',
        __RequestVerificationToken: verificationToken(page),
      },
      { headers: FORM, tags: { name: 'POST /login' } },
    );
    loggedIn = check(res, {
      'login ok (Log out link shown)': (r) => r.status === 200 && r.body.includes('ico-logout'),
    });
  });
  if (!loggedIn) return;
  sleep(1);

  // Browse 1-3 random categories, remember the products seen
  let products = [];
  let token = '';
  group('B2_Browse', () => {
    const visits = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < visits; i++) {
      const path = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      const res = http.get(`${BASE_URL}${path}`, { tags: { name: 'GET /{category}' } });
      check(res, { 'category page 200': (r) => r.status === 200 });
      const ids = res.html().find('.product-item').map((_, el) => el.attr('data-productid'));
      products = products.concat(ids.filter((id) => !!id));
      token = verificationToken(res) || token;
      sleep(1);
    }
  });

  // Only some users add to cart (random 50%), and a random number of products (1-3)
  if (products.length > 0 && Math.random() < 0.5) {
    group('B3_Add_To_Cart', () => {
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const id = products[Math.floor(Math.random() * products.length)];
        const res = http.post(
          `${BASE_URL}/addproducttocart/catalog/${id}/1/1`,
          { __RequestVerificationToken: token },
          { headers: { ...FORM, 'X-Requested-With': 'XMLHttpRequest' }, tags: { name: 'POST /addproducttocart' } },
        );
        // Products that need options (size, colour...) answer with a redirect to the
        // product page instead of success; both are valid shop behaviour.
        check(res, {
          'add to cart answered': (r) => r.status === 200 && (r.json('success') === true || !!r.json('redirect')),
        });
      }
      const cart = http.get(`${BASE_URL}/cart`, { tags: { name: 'GET /cart' } });
      check(cart, { 'cart page 200': (r) => r.status === 200 });
    });
  }

  group('B4_Logout', () => {
    const res = http.get(`${BASE_URL}/logout`, { tags: { name: 'GET /logout' } });
    check(res, { 'logged out (Log in link shown)': (r) => r.status === 200 && r.body.includes('ico-login') });
  });
  sleep(1);
}
