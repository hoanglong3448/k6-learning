import http from 'k6/http';
import { sleep } from 'k6';

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1); // think time: wait 1 second like a real user
}