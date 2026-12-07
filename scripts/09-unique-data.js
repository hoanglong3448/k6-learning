import http from 'k6/http';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const users = new SharedArray('users', function () {
  return JSON.parse(open('../data/users-object.json')).users;
});

export const options = {
  scenarios: {
    'use-all-the-data': {
      executor: 'shared-iterations',
      vus: 4,
      iterations: 16, // must be <= users.length, or the last rows are undefined
      maxDuration: '1h',
    },
  },
};

export default function () {
  // iterationInTest is unique across ALL VUs (0, 1, 2, ...), also in the cloud
  const user = users[exec.scenario.iterationInTest];
  console.log(`VU ${exec.vu.idInTest}: ${JSON.stringify(user)}`);
  http.get('https://quickpizza.grafana.com/');
}
