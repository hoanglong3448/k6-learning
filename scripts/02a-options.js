// Lesson 6: fixed load set in options instead of on the command line
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1);
}
