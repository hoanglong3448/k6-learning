import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  // Ramp up -> hold -> ramp down
  stages: [
    { duration: '10s', target: 5 }, // go from 0 to 5 VUs in 10s
    { duration: '20s', target: 5 }, // stay at 5 VUs for 20s
    { duration: '10s', target: 0 }, // go down to 0 VUs in 10s
  ],
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1);
}
