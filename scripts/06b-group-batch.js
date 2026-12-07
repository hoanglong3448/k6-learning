// Lesson 11: sequential requests vs http.batch, with a threshold on group_duration per group
import http from 'k6/http';
import { group, sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  thresholds: {
    'group_duration{group:::individualRequests}': ['avg < 1000'],
    'group_duration{group:::batchRequests}': ['avg < 1000'],
    // sleep(1) alone makes the iteration longer than 1s, so this one fails on purpose
    iteration_duration: ['avg < 1000'],
  },
};

export default function () {
  group('individualRequests', function () {
    http.get(`${BASE_URL}/`);
    http.get(`${BASE_URL}/api/names`);
    http.get(`${BASE_URL}/api/quotes`);
  });

  group('batchRequests', function () {
    // the three requests go out in parallel
    http.batch([
      ['GET', `${BASE_URL}/`],
      ['GET', `${BASE_URL}/api/names`],
      ['GET', `${BASE_URL}/api/quotes`],
    ]);
  });

  sleep(1);
}
