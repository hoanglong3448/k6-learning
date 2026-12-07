// Lesson 16: the three kinds of import
import http from 'k6/http'; // 1. built-in k6 module
import { randomIntBetween } from '../lib/utils.js'; // 2. local file module
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js'; // 3. remote https module

export default function () {
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));

  console.log('randomString(5):', randomString(5));
  console.log('randomString(5):', randomString(5));

  const res = http.get('https://quickpizza.grafana.com/api/names');
  console.log('status:', res.status);
}
