import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export default function () {
  const res = http.get(`${BASE_URL}/api/names`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  console.log(`Tested against ${BASE_URL}`);

  // A variable you didn't pass with -e is undefined
  if (__ENV.MESSAGE) {
    console.log(`MESSAGE: ${__ENV.MESSAGE}`);
  } else {
    console.log('MESSAGE is undefined');
  }
}
