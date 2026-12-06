// Lesson 6 exercise: spike test (1 VU -> 10 VUs suddenly -> back to 1)
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  stages: [
    { duration: '5s', target: 1 },   // calm
    { duration: '5s', target: 10 },  // sudden spike
    { duration: '10s', target: 10 }, // hold the spike
    { duration: '5s', target: 1 },   // drop back
    { duration: '5s', target: 1 },   // recovery
  ],
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1);
}
