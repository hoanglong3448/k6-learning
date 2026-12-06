// Lesson 9 exercise: one check that fails on purpose to see the ✗ mark
import http from 'k6/http';
import { check } from 'k6';

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/names');
  check(res, {
    'status is 200': (r) => r.status === 200,
    'status is 201 (wrong on purpose)': (r) => r.status === 201,
  });
}
