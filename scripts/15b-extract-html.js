// Lesson 21: pull values out of an HTML response, two ways
import http from 'k6/http';
import { check } from 'k6';
import { findBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const res = http.get('https://quickpizza.grafana.com/');

  // 1. CSS selector, the same pattern the recorder wrote for nopCommerce:
  //    response.html().find('input[name=__RequestVerificationToken]').first().attr('value')
  const description = res.html().find('meta[name=description]').first().attr('content');

  // 2. findBetween: the text between a left and a right marker
  const title = findBetween(res.body, '<title>', '</title>');

  console.log(`description: ${description}`);
  console.log(`title: ${title}`);

  check(res, {
    'status 200': (r) => r.status === 200,
    'found description': () => description === 'QuickPizza',
    'found title': () => title === 'QuickPizza',
  });
}
