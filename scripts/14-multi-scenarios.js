import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  scenarios: {
    browsers: {
      executor: 'constant-vus',
      exec: 'browse',        // function to run
      vus: 3,
      duration: '30s',
    },
    readers: {
      executor: 'per-vu-iterations',
      exec: 'readQuotes',
      vus: 2,
      iterations: 5,
      startTime: '10s',      // start 10s after the test begins
    },
  },
  thresholds: {
    'http_req_duration{scenario:browsers}': ['p(95)<1000'],
  },
};

export function browse() {
  http.get(`${BASE_URL}/`);
  sleep(1);
}

export function readQuotes() {
  http.get(`${BASE_URL}/api/quotes`);
  sleep(1);
}
