// Lesson 22: capstone - scenarios + data file + correlation + groups + checks + thresholds
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { BASE_URL, login } from '../lib/auth.js';

const users = new SharedArray('users', () => JSON.parse(open('../data/users.json')));
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    order_pizza: {
      executor: 'ramping-vus',
      exec: 'orderPizza',
      stages: [
        { duration: '10s', target: 3 },
        { duration: '20s', target: 3 },
        { duration: '5s', target: 0 },
      ],
    },
    browse: {
      executor: 'constant-arrival-rate',
      exec: 'browse',
      rate: 2,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 2,
      maxVUs: 4,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],
    'http_req_duration{group:::02_Get_Pizza}': ['p(95)<1000'],
    'http_req_duration{scenario:browse}': ['p(95)<800'],
  },
};

export function orderPizza() {
  const user = users[Math.floor(Math.random() * users.length)];
  let token;

  group('01_Login', () => {
    token = login(user.username, user.password);
  });
  if (!token) return;

  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };
  let pizzaId;

  group('02_Get_Pizza', () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({
        maxCaloriesPerSlice: 1000,
        mustBeVegetarian: false,
        excludedIngredients: [],
        excludedTools: [],
        maxNumberOfToppings: 5,
        minNumberOfToppings: 2,
      }),
      auth,
    );
    check(res, { 'pizza 200': (r) => r.status === 200 });
    pizzaId = res.json('pizza.id');
  });

  group('03_Rate_Pizza', () => {
    const res = http.post(`${BASE_URL}/api/ratings`, JSON.stringify({ pizza_id: pizzaId, stars: 5 }), auth);
    check(res, { 'rating created': (r) => r.status === 200 || r.status === 201 });
  });

  sleep(1);
}

export function browse() {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { 'quotes 200': (r) => r.status === 200 });
}
