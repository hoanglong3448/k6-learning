// Lesson 10 exercise: a threshold that fails on purpose
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<10'], // fails on purpose: 10ms is impossible -> exit code 99
    http_req_failed: ['rate<0.01'],   // less than 1% errors
    checks: ['rate>0.99'],            // more than 99% checks pass
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/quotes');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
