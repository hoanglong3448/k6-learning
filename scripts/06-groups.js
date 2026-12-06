import http from 'k6/http';
import { group, check, sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  vus: 3,
  duration: '20s',
  thresholds: {
    'http_req_duration{group:::01_Home}': ['p(95)<1000'],
    'http_req_duration{group:::02_Browse}': ['p(95)<500'],
  },
};

export default function () {
  group('01_Home', () => {
    const res = http.get(`${BASE_URL}/`);
    check(res, { 'home 200': (r) => r.status === 200 });
  });

  group('02_Browse', () => {
    http.get(`${BASE_URL}/api/names`);
    http.get(`${BASE_URL}/api/quotes`);
  });

  sleep(1);
}
