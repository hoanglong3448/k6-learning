// Lesson 9: check() returns true/false, so the script can act on the result
import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/names');

  const ok = check(res, { 'status is 500': (r) => r.status === 500 });

  if (ok) {
    console.log('yes, it is 500');
  } else {
    console.log(`no, it is ${res.status}`);
  }

  sleep(1);
}
